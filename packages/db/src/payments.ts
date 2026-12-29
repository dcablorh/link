import {
  assetKey,
  assetLabel,
  newOpaqueId,
  reconcilePayment,
  type DestinationRef,
  type InvoiceForReconcile,
  type InvoiceStatus,
  type NetworkId,
  type ReconcileDecision,
  type VerifiedPaymentEvent,
} from "@sottolink/domain";
import type { Db } from "./client.js";
import { audit, newId } from "./auth.js";
import { mapInvoice, mapLedgerEvent, type InvoiceRecord } from "./types.js";

export interface ProcessPaymentConfig {
  network: NetworkId;
  contractId: string;
}

export interface ProcessPaymentResult {
  duplicate: boolean;
  decision: ReconcileDecision;
  ledgerEventId: string | null;
  receiptPublicId: string | null;
}

function destinationLabel(destination: DestinationRef): string {
  switch (destination.kind) {
    case "muxed_contract":
      return `${destination.contractId}#${destination.invoiceId.toString()}`;
    case "contract":
      return destination.contractId;
    case "account":
      return destination.address;
  }
}

function invoiceForReconcile(invoice: InvoiceRecord, config: ProcessPaymentConfig): InvoiceForReconcile | null {
  if (invoice.expectedAssetMinor === null) return null;
  return {
    id: invoice.id,
    invoiceSeq: invoice.invoiceSeq,
    status: invoice.status,
    localCurrency: invoice.localCurrency,
    asset: invoice.asset,
    totalMinor: invoice.expectedAssetMinor,
    receivedMinor: invoice.receivedMinor,
    dueAtMs: invoice.dueAtMs,
    contractId: invoice.contractId ?? config.contractId,
    settlementAddress: config.contractId,
  };
}

/**
 * Applies a verified finalized ledger payment exactly once. The ledger event insert
 * is guarded by the unique (network, tx_hash, event_index) constraint, and the invoice
 * row is locked for update so concurrent partial payments serialize safely.
 */
export async function processVerifiedPayment(
  db: Db,
  event: VerifiedPaymentEvent,
  config: ProcessPaymentConfig,
): Promise<ProcessPaymentResult> {
  return db.transaction(async (tx) => {
    const dup = await tx.query(
      "select id from ledger_events where network=$1 and tx_hash=$2 and event_index=$3",
      [event.network, event.txHash, event.eventIndex],
    );
    if (dup.rows[0]) {
      return {
        duplicate: true,
        decision: { kind: "duplicate", reason: "Ledger event was already processed" },
        ledgerEventId: String((dup.rows[0] as { id: string }).id),
        receiptPublicId: null,
      };
    }

    let invoice: InvoiceRecord | null = null;
    let seq: bigint | null = null;
    if (event.destination.kind === "muxed_contract") {
      seq = event.destination.invoiceId;
    } else if (event.destination.kind === "contract" && event.reference) {
      seq = /^[0-9]{1,20}$/.test(event.reference) ? BigInt(event.reference) : null;
    }
    // Invoice sequence is global, but a payment on another router must never
    // become visible in another merchant's history.
    const destinationMatchesRoute = event.destination.kind === "account"
      ? event.destination.address === config.contractId
      : event.destination.contractId === config.contractId;
    if (seq !== null && destinationMatchesRoute) {
      const invRes = await tx.query(
        `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id
          where i.invoice_seq = $1 and i.contract_id = $2 for update of i`,
        [seq.toString(), config.contractId],
      );
      const row = invRes.rows[0];
      if (row) invoice = mapInvoice(row as any, []);
    }

    const reconcileTarget = invoice ? invoiceForReconcile(invoice, config) : null;
    if (invoice && reconcileTarget === null) {
      const decision: ReconcileDecision = {
        kind: "exception",
        reason: "invoice_not_payable",
        appliedMinor: 0n,
        excessMinor: event.amountMinor,
        detail: "Invoice has no locked payment quote yet. The payment is held for review.",
      };
      return recordDecision(tx, event, invoice, decision);
    }

    const decision = reconcilePayment(event, reconcileTarget, config, null);
    return recordDecision(tx, event, invoice, decision);
  });
}

async function recordDecision(
  tx: Db,
  event: VerifiedPaymentEvent,
  invoice: InvoiceRecord | null,
  decision: ReconcileDecision,
): Promise<ProcessPaymentResult> {
  if (decision.kind === "duplicate") {
    return { duplicate: true, decision, ledgerEventId: null, receiptPublicId: null };
  }
  const ledgerEventId = newId("lev");
  const applied = decision.kind === "allocated" || decision.kind === "exception" ? decision.appliedMinor : 0n;
  const excess = decision.kind === "allocated" || decision.kind === "exception" ? decision.excessMinor : 0n;
  const outcome =
    decision.kind === "rejected" ? "rejected" : decision.kind === "allocated" ? "allocated" : "exception";
  const reason = decision.kind === "rejected" ? decision.reason : decision.kind === "exception" ? decision.reason : null;
  const detail = decision.kind === "exception" ? decision.detail : null;

  await tx.query(
    `insert into ledger_events (
       id, network, tx_hash, event_index, ledger_sequence, ledger_close_time_ms, asset_key,
       from_address, to_address, amount_minor, invoice_id, outcome, outcome_reason, detail, applied_minor, excess_minor
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
    [
      ledgerEventId,
      event.network,
      event.txHash,
      event.eventIndex,
      event.ledgerSequence.toString(),
      event.ledgerCloseTimeMs.toString(),
      assetKey(event.asset),
      event.from,
      destinationLabel(event.destination),
      event.amountMinor.toString(),
      invoice?.id ?? null,
      outcome,
      reason,
      detail,
      applied.toString(),
      excess.toString(),
    ],
  );

  let receiptPublicId: string | null = null;
  if (invoice && applied > 0n) {
    const previous = invoice.status;
    const received = invoice.receivedMinor + applied;
    const expected = invoice.expectedAssetMinor ?? 0n;
    const newStatus: InvoiceStatus = received >= expected ? "paid" : "partially_paid";
    const late =
      decision.kind === "allocated"
        ? decision.late
        : Boolean(invoice.dueAtMs && Number(event.ledgerCloseTimeMs) > invoice.dueAtMs);
    await tx.query(
      `update invoices set received_minor=$1, status=$2, late=$3,
         paid_at_ms = case when $2 = 'paid' then $4 else paid_at_ms end,
         updated_at=now(), version=version+1 where id=$5`,
      [received.toString(), newStatus, late, event.ledgerCloseTimeMs.toString(), invoice.id],
    );
    await tx.query(
      "insert into allocations (id, invoice_id, ledger_event_id, amount_minor) values ($1,$2,$3,$4)",
      [newId("alc"), invoice.id, ledgerEventId, applied.toString()],
    );
    const receiptCode = newOpaqueId("rcpt");
    receiptPublicId = receiptCode;
    await tx.query(
      `insert into receipts (id, public_token, invoice_id, ledger_event_id, amount_minor, asset_label,
         tx_hash, network, ledger_sequence, ledger_close_time_ms, issued_at_ms)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        newId("rct"),
        receiptCode,
        invoice.id,
        ledgerEventId,
        applied.toString(),
        assetLabel(invoice.asset),
        event.txHash,
        event.network,
        event.ledgerSequence.toString(),
        event.ledgerCloseTimeMs.toString(),
        event.ledgerCloseTimeMs.toString(),
      ],
    );
    await tx.query(
      "insert into outbox (id, topic, payload) values ($1,$2,$3)",
      [
        newId("obx"),
        "payment.received",
        JSON.stringify({
          invoiceId: invoice.id,
          amountMinor: applied.toString(),
          txHash: event.txHash,
          status: newStatus,
          previousStatus: previous,
        }),
      ],
    );
    const endpoints = await tx.query(
      "select id from webhook_endpoints where store_id=$1 and active=true",
      [invoice.storeId],
    );
    for (const ep of endpoints.rows as { id: string }[]) {
      await tx.query(
        `insert into webhook_deliveries (id, endpoint_id, event_id, event_type, payload)
         values ($1,$2,$3,$4,$5) on conflict do nothing`,
        [
          newId("whd"),
          ep.id,
          ledgerEventId,
          "payment.confirmed",
          JSON.stringify({
            invoiceId: invoice.id,
            invoiceSeq: invoice.invoiceSeq.toString(),
            amountMinor: applied.toString(),
            txHash: event.txHash,
            network: event.network,
            status: newStatus,
          }),
        ],
      );
    }
  }

  if (decision.kind === "exception") {
    let merchantId = invoice?.merchantId ?? null;
    let storeId = invoice?.storeId ?? null;
    if (!storeId && event.destination.kind === "muxed_contract") {
      const storeRes = await tx.query(
        "select id, merchant_id from stores where contract_id = $1 limit 1",
        [event.destination.contractId],
      );
      const storeRow = storeRes.rows[0] as { id: string; merchant_id: string } | undefined;
      if (storeRow) {
        merchantId = storeRow.merchant_id;
        storeId = storeRow.id;
      }
    }
    await tx.query(
      `insert into exceptions (id, merchant_id, store_id, ledger_event_id, invoice_id, reason, amount_minor, excess_minor, detail)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        newId("exc"),
        merchantId,
        storeId,
        ledgerEventId,
        invoice?.id ?? null,
        decision.reason,
        applied.toString(),
        excess.toString(),
        decision.detail,
      ],
    );
  }

  if (invoice) {
    await audit(tx, {
      merchantId: invoice.merchantId,
      storeId: invoice.storeId,
      action: "payment.process",
      entityType: "invoice",
      entityId: invoice.id,
      outcome: outcome === "rejected" ? "failed" : "success",
      metadata: { ledgerEventId, outcome, reason, txHash: event.txHash },
    });
  }

  return { duplicate: false, decision, ledgerEventId, receiptPublicId };
}

export async function listPayments(db: Db, actor: { merchantId: string; storeId: string | null }, limit = 100) {
  const params: unknown[] = [actor.merchantId];
  let where = "i.merchant_id = $1";
  let unmatched = "";
  if (actor.storeId) {
    params.push(actor.storeId);
    where += ` and i.store_id = $${params.length}`;
    unmatched = ` or (le.invoice_id is null and exists (
      select 1 from stores st
      where st.id = $${params.length} and st.merchant_id = $1 and st.contract_id is not null
        and (le.to_address = st.contract_id or le.to_address like st.contract_id || '#%')
    ))`;
  }
  params.push(Math.min(Math.max(limit, 1), 200));
  const res = await db.query(
    `select le.*, i.public_token, i.invoice_seq, i.store_id, s.name as store_name
       from ledger_events le
       left join invoices i on i.id = le.invoice_id
       left join stores s on s.id = i.store_id
      where (${where})${unmatched}
      order by le.ledger_close_time_ms desc, le.created_at desc
      limit $${params.length}`,
    params,
  );
  return res.rows.map((row: any) => ({
    ...mapLedgerEvent(row),
    invoicePublicToken: row.public_token ?? null,
    invoiceSeq: row.invoice_seq ? String(row.invoice_seq) : null,
    storeName: row.store_name ?? null,
  }));
}

export async function listExceptions(db: Db, actor: { merchantId: string; storeId: string | null }) {
  const params: unknown[] = [actor.merchantId];
  let where = "e.merchant_id = $1";
  let orphan = "false";
  if (actor.storeId) {
    params.push(actor.storeId);
    where += ` and e.store_id = $${params.length}`;
    orphan = `(e.merchant_id is null and e.store_id is null and exists (
      select 1 from stores st
      where st.id = $${params.length} and st.merchant_id = $1 and st.contract_id is not null
        and (le.to_address = st.contract_id or le.to_address like st.contract_id || '#%')
    ))`;
  }
  const res = await db.query(
    `select e.*, le.tx_hash, le.network, le.ledger_close_time_ms, le.asset_key, le.amount_minor as event_amount_minor,
            le.from_address, le.to_address, i.public_token, i.invoice_seq, coalesce(e.store_id, i.store_id) as store_id, s.name as store_name
       from exceptions e
       join ledger_events le on le.id = e.ledger_event_id
       left join invoices i on i.id = e.invoice_id
       left join stores s on s.id = coalesce(e.store_id, i.store_id)
      where (${where}) or ${orphan}
      order by e.created_at desc`,
    params,
  );
  const listed = res.rows.map((row: any) => ({
    id: row.id,
    ledgerEventId: row.ledger_event_id,
    invoiceId: row.invoice_id ?? null,
    reason: row.reason,
    amountMinor: String(row.amount_minor),
    excessMinor: String(row.excess_minor),
    detail: row.detail,
    status: row.status,
    resolutionNote: row.resolution_note ?? null,
    resolvedBy: row.resolved_by ?? null,
    resolvedAt: row.resolved_at ? new Date(row.resolved_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    txHash: row.tx_hash,
    network: row.network,
    ledgerCloseTimeMs: String(row.ledger_close_time_ms),
    assetKey: row.asset_key,
    eventAmountMinor: String(row.event_amount_minor),
    fromAddress: row.from_address,
    toAddress: row.to_address,
    invoicePublicToken: row.public_token ?? null,
    invoiceSeq: row.invoice_seq ? String(row.invoice_seq) : null,
    storeName: row.store_name ?? null,
  }));
  return [...listed, ...(await listRejectedWithoutException(db, actor))];
}




async function listRejectedWithoutException(db: Db, actor: { merchantId: string; storeId: string | null }) {
  if (!actor.storeId) return [];
  const res = await db.query(
    `select le.*, i.public_token, i.invoice_seq
       from ledger_events le
       left join invoices i on i.id = le.invoice_id
      where le.outcome = 'rejected'
        and not exists (select 1 from exceptions ex where ex.ledger_event_id = le.id)
        and (
          (i.merchant_id = $1 and i.store_id = $2)
          or exists (
            select 1 from stores st
            where st.id = $2 and st.merchant_id = $1 and st.contract_id is not null
              and (le.to_address = st.contract_id or le.to_address like st.contract_id || '#%')
          )
        )
      order by le.ledger_close_time_ms desc`,
    [actor.merchantId, actor.storeId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    ledgerEventId: row.id,
    invoiceId: row.invoice_id ?? null,
    reason: row.outcome_reason ?? "rejected",
    amountMinor: String(row.amount_minor),
    excessMinor: String(row.amount_minor),
    detail: row.detail || (row.outcome_reason === "wrong_destination"
      ? "This payment was sent to a payment address that does not belong to this invoice. It was not credited."
      : "This payment was rejected and was not credited."),
    status: "open",
    resolutionNote: null,
    resolvedBy: null,
    resolvedAt: null,
    createdAt: new Date(row.created_at).toISOString(),
    txHash: row.tx_hash,
    network: row.network,
    ledgerCloseTimeMs: String(row.ledger_close_time_ms),
    assetKey: row.asset_key,
    eventAmountMinor: String(row.amount_minor),
    fromAddress: row.from_address,
    toAddress: row.to_address,
    invoicePublicToken: row.public_token ?? null,
    invoiceSeq: row.invoice_seq ? String(row.invoice_seq) : null,
    storeName: null,
    reviewOnly: true,
  }));
}

export async function resolveException(
  db: Db,
  actor: { userId: string; merchantId: string; storeId: string | null },
  exceptionId: string,
  input: { action: "resolve" | "dismiss"; note: string },
) {
  return db.transaction(async (tx) => {
    const res = await tx.query(
      `select e.*, i.merchant_id as invoice_merchant_id, i.store_id as invoice_store_id from exceptions e
         left join invoices i on i.id = e.invoice_id where e.id = $1`,
      [exceptionId],
    );
    const row = res.rows[0] as any;
    if (!row) throw new Error("Exception not found");
    let merchantId = row.merchant_id ?? row.invoice_merchant_id;
    let storeId = row.store_id ?? row.invoice_store_id;
    if (!merchantId && !storeId && actor.storeId) {
      const owned = await tx.query(
        `select st.merchant_id, st.id as store_id
           from ledger_events le
           join stores st on st.id = $2 and st.merchant_id = $3 and st.contract_id is not null
          where le.id = $1
            and (le.to_address = st.contract_id or le.to_address like st.contract_id || '#%')`,
        [row.ledger_event_id, actor.storeId, actor.merchantId],
      );
      if (owned.rows[0]) {
        merchantId = owned.rows[0].merchant_id;
        storeId = owned.rows[0].store_id;
      }
    }
    if (merchantId !== actor.merchantId || (actor.storeId && storeId !== actor.storeId)) {
      throw new Error("Exception not found in this store");
    }
    if (row.status !== "open") throw new Error("Exception is already closed");
    await tx.query(
      `update exceptions set status=$1, resolution_note=$2, resolved_by=$3, resolved_at=now() where id=$4`,
      [input.action === "resolve" ? "resolved" : "dismissed", input.note, actor.userId, exceptionId],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: input.action === "resolve" ? "exception.resolve" : "exception.dismiss",
      entityType: "exception",
      entityId: exceptionId,
      outcome: "success",
      metadata: { note: input.note },
    });
    return { id: exceptionId, status: input.action === "resolve" ? "resolved" : "dismissed" };
  });
}
