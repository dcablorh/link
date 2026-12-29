import { assetKey, assetLabel, assertCan, DomainError, type Actor } from "@sottolink/domain";
import type { Db } from "./client.js";
import { num } from "./client.js";
import { audit } from "./auth.js";
import { mapInvoice, type InvoiceRecord, type ReceiptRecord } from "./types.js";
import { getStore } from "./invoices.js";

export interface ReceiptPublic {
  id: string;
  publicId: string;
  invoiceId: string;
  invoiceSeq: string;
  storeName: string;
  merchantName: string;
  amountMinor: string;
  assetLabel: string;
  txHash: string;
  network: string;
  ledgerSequence: string;
  ledgerCloseTimeMs: string;
  issuedAtMs: string;
  invoiceStatus: string;
}

export async function getReceiptByPublicId(db: Db, receiptPublicId: string): Promise<ReceiptPublic> {
  const res = await db.query(
    `select r.*, i.invoice_seq, i.status as invoice_status, i.public_token as invoice_public_token,
            s.name as store_name, m.name as merchant_name
       from receipts r
       join invoices i on i.id = r.invoice_id
       join stores s on s.id = i.store_id
       join merchants m on m.id = i.merchant_id
      where r.public_token = $1`,
    [receiptPublicId],
  );
  const row = res.rows[0] as any;
  if (!row) throw new DomainError("VALIDATION_ERROR", "Receipt not found");
  return {
    id: row.id,
    publicId: row.public_token,
    invoiceId: row.invoice_id,
    invoiceSeq: String(row.invoice_seq),
    storeName: row.store_name,
    merchantName: row.merchant_name,
    amountMinor: String(row.amount_minor),
    assetLabel: row.asset_label,
    txHash: row.tx_hash,
    network: row.network,
    ledgerSequence: String(row.ledger_sequence),
    ledgerCloseTimeMs: String(row.ledger_close_time_ms),
    issuedAtMs: String(row.issued_at_ms),
    invoiceStatus: row.invoice_status,
  };
}

export async function listReceiptsForInvoice(db: Db, invoiceId: string): Promise<ReceiptRecord[]> {
  const res = await db.query("select * from receipts where invoice_id = $1 order by issued_at_ms asc", [invoiceId]);
  return res.rows.map((row: any) => ({
    id: row.id,
    publicToken: row.public_token,
    invoiceId: row.invoice_id,
    ledgerEventId: row.ledger_event_id,
    amountMinor: num(row.amount_minor),
    assetLabel: row.asset_label,
    txHash: row.tx_hash,
    network: row.network,
    ledgerSequence: num(row.ledger_sequence),
    ledgerCloseTimeMs: num(row.ledger_close_time_ms),
    issuedAtMs: num(row.issued_at_ms),
  }));
}

export interface DailyReportRow {
  date: string;
  settledAssetMinor: string;
  refundsAssetMinor: string;
  netAssetMinor: string;
  paymentsCount: number;
  invoicesCreated: number;
  invoicesPaid: number;
  localInvoicedEstimateMinor: string;
}

export interface DailyReport {
  timezone: string;
  assetCode: string;
  assetKey: string;
  assetLabel: string;
  localCurrency: string;
  fromMs: number;
  toMs: number;
  rows: DailyReportRow[];
  totals: {
    settledAssetMinor: string;
    refundsAssetMinor: string;
    netAssetMinor: string;
    paymentsCount: number;
    invoicesCreated: number;
    invoicesPaid: number;
    localInvoicedEstimateMinor: string;
  };
  notes: string;
}

function dayKey(ms: number, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  return fmt.format(new Date(ms));
}

/**
 * Daily reconciliation report. Settled asset totals come from finalized ledger
 * events and confirmed refunds; local-currency invoice totals are shown separately
 * as merchant-facing estimates, never as settled asset amounts.
 */
export async function getDailyReport(
  db: Db,
  actor: Actor,
  range: { fromMs: number; toMs: number },
): Promise<DailyReport> {
  assertCan(actor, "report:read", actor.storeId);
  if (!actor.storeId) throw new DomainError("FORBIDDEN", "No store selected");
  const store = await getStore(db, actor.storeId, actor.merchantId);
  const assetCode = store.asset.kind === "native" ? "XLM" : store.asset.code!;
  const exactAssetKey = assetKey(store.asset);

  const invoiceRows = await db.query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id
      where i.store_id = $1 and i.created_at >= to_timestamp($2 / 1000.0) and i.created_at <= to_timestamp($3 / 1000.0)`,
    [store.id, String(range.fromMs), String(range.toMs)],
  );
  const ledgerRows = await db.query(
    `select le.*, i.public_token, i.invoice_seq from ledger_events le
       join invoices i on i.id = le.invoice_id
      where i.store_id = $1 and le.applied_minor > 0
        and le.ledger_close_time_ms >= $2 and le.ledger_close_time_ms <= $3 and le.asset_key=$4`,
    [store.id, String(range.fromMs), String(range.toMs), exactAssetKey],
  );
  const refundRows = await db.query(
    `select * from refunds where store_id = $1 and status = 'confirmed'
       and updated_at >= to_timestamp($2 / 1000.0) and updated_at <= to_timestamp($3 / 1000.0)
       and asset_code=$4 and asset_issuer is not distinct from $5`,
    [store.id, String(range.fromMs), String(range.toMs), assetCode, store.asset.kind === "credit" ? store.asset.issuer ?? null : store.asset.kind === "contract" ? store.asset.contractId ?? null : null],
  );

  const buckets = new Map<string, DailyReportRow>();
  const ensure = (date: string): DailyReportRow => {
    let row = buckets.get(date);
    if (!row) {
      row = {
        date,
        settledAssetMinor: "0",
        refundsAssetMinor: "0",
        netAssetMinor: "0",
        paymentsCount: 0,
        invoicesCreated: 0,
        invoicesPaid: 0,
        localInvoicedEstimateMinor: "0",
      };
      buckets.set(date, row);
    }
    return row;
  };
  const settledByDay = new Map<string, bigint>();
  const refundsByDay = new Map<string, bigint>();

  for (const row of ledgerRows.rows as any[]) {
    const day = dayKey(Number(row.ledger_close_time_ms), store.timezone);
    const bucket = ensure(day);
    bucket.paymentsCount += 1;
    settledByDay.set(day, (settledByDay.get(day) ?? 0n) + BigInt(row.applied_minor));
  }
  for (const row of invoiceRows.rows as any[]) {
    const day = dayKey(new Date(row.created_at).getTime(), store.timezone);
    const bucket = ensure(day);
    bucket.invoicesCreated += 1;
    if (row.status === "paid") bucket.invoicesPaid += 1;
    bucket.localInvoicedEstimateMinor = (
      BigInt(bucket.localInvoicedEstimateMinor) + BigInt(row.total_minor)
    ).toString();
  }
  for (const row of refundRows.rows as any[]) {
    const day = dayKey(new Date(row.updated_at).getTime(), store.timezone);
    const bucket = ensure(day);
    refundsByDay.set(day, (refundsByDay.get(day) ?? 0n) + BigInt(row.amount_minor));
  }

  const rows = [...buckets.values()].sort((a, b) => a.date.localeCompare(b.date));
  let totalSettled = 0n;
  let totalRefunds = 0n;
  let totalPayments = 0;
  let totalCreated = 0;
  let totalPaid = 0;
  let totalLocal = 0n;
  for (const row of rows) {
    const settled = settledByDay.get(row.date) ?? 0n;
    const refunds = refundsByDay.get(row.date) ?? 0n;
    row.settledAssetMinor = settled.toString();
    row.refundsAssetMinor = refunds.toString();
    row.netAssetMinor = (settled - refunds).toString();
    totalSettled += settled;
    totalRefunds += refunds;
    totalPayments += row.paymentsCount;
    totalCreated += row.invoicesCreated;
    totalPaid += row.invoicesPaid;
    totalLocal += BigInt(row.localInvoicedEstimateMinor);
  }

  return {
    timezone: store.timezone,
    assetCode,
    assetKey: exactAssetKey,
    assetLabel: assetLabel(store.asset),
    localCurrency: store.displayCurrency,
    fromMs: range.fromMs,
    toMs: range.toMs,
    rows,
    totals: {
      settledAssetMinor: totalSettled.toString(),
      refundsAssetMinor: totalRefunds.toString(),
      netAssetMinor: (totalSettled - totalRefunds).toString(),
      paymentsCount: totalPayments,
      invoicesCreated: totalCreated,
      invoicesPaid: totalPaid,
      localInvoicedEstimateMinor: totalLocal.toString(),
    },
    notes:
      "Settled and refund amounts are base units (USDC has 7 decimals for credit assets, 7 for XLM). Gross local invoiced totals include all invoices created, including drafts and cancelled invoices; estimates are in minor units and are not settled fiat. Dates use the store timezone.",
  };
}

export async function getIndexerState(db: Db, id = "sac_transfer"): Promise<{ cursor: string | null; lastLedger: number | null }> {
  const res = await db.query("select * from indexer_state where id = $1", [id]);
  const row = res.rows[0] as any;
  return { cursor: row?.cursor ?? null, lastLedger: row?.last_ledger ? Number(row.last_ledger) : null };
}

export async function setIndexerState(db: Db, input: { id?: string; cursor: string | null; lastLedger: number }): Promise<void> {
  await db.query(
    `insert into indexer_state (id, cursor, last_ledger, updated_at) values ($1,$2,$3,now())
     on conflict (id) do update set cursor = excluded.cursor, last_ledger = excluded.last_ledger, updated_at = now()`,
    [input.id ?? "sac_transfer", input.cursor, input.lastLedger],
  );
}

/** Owner-only store settlement destination update. Cashiers cannot call this. */
export async function updateStoreSettlement(
  db: Db,
  actor: Actor,
  input: { settlementAddress: string; contractId?: string | null },
): Promise<void> {
  assertCan(actor, "wallet:change", actor.storeId);
  if (actor.role !== "owner" || !actor.storeId) {
    throw new DomainError("FORBIDDEN", "Only the owner can change the settlement destination");
  }
  if (actor.storeId === "store_circle_testnet") {
    const current = await getStore(db, actor.storeId, actor.merchantId);
    if (input.settlementAddress !== current.settlementAddress || (input.contractId && input.contractId !== current.contractId)) {
      throw new DomainError("FORBIDDEN", "Circle Testnet settlement is locked to its independently verified router. Provision a new workspace to change it.");
    }
  }
  await db.query(
    "update stores set settlement_address=$1, contract_id=coalesce($2, contract_id), updated_at=now() where id=$3 and merchant_id=$4",
    [input.settlementAddress, input.contractId ?? null, actor.storeId, actor.merchantId],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "store.update_settlement",
    entityType: "store",
    entityId: actor.storeId,
    outcome: "success",
  });
}

export async function getInvoiceWithLinesForMerchant(db: Db, invoiceId: string): Promise<InvoiceRecord | null> {
  const res = await db.query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id where i.id = $1`,
    [invoiceId],
  );
  const row = res.rows[0];
  if (!row) return null;
  const lines = await db.query("select * from invoice_lines where invoice_id = $1 order by position asc", [invoiceId]);
  return mapInvoice(
    row,
    lines.rows.map((l: any) => ({
      id: l.id,
      description: l.description,
      quantity: Number(l.quantity),
      unitPriceMinor: num(l.unit_price_minor),
      discountMinor: num(l.discount_minor),
      netMinor: num(l.net_minor),
    })),
  );
}
