import {
  assertCan,
  assertEditable,
  assertTransitionInvoice,
  calculateInvoiceTotals,
  createQuote as createDomainQuote,
  DomainError,
  mulDivRoundHalfUp,
  newOpaqueId,
  type Actor,
  type CreateInvoiceInput,
} from "@sottolink/domain";
import type { Db } from "./client.js";
import { bool, num } from "./client.js";
import { audit, newId } from "./auth.js";
import { getFxRate } from "./config.js";
import { circleNewInvoiceBlocked } from "./circle-workspace.js";
import {
  mapInvoice,
  mapQuote,
  mapStore,
  type InvoiceLineRecord,
  type InvoiceRecord,
  type QuoteRecord,
  type StoreRow,
} from "./types.js";

export async function getStore(db: Db, storeId: string, merchantId?: string): Promise<StoreRow> {
  const res = await db.query(
    merchantId
      ? "select * from stores where id = $1 and merchant_id = $2"
      : "select * from stores where id = $1",
    merchantId ? [storeId, merchantId] : [storeId],
  );
  const row = res.rows[0];
  if (!row) throw new DomainError("VALIDATION_ERROR", "Store not found");
  return mapStore(row);
}

export async function listStores(db: Db, merchantId: string): Promise<StoreRow[]> {
  const res = await db.query("select * from stores where merchant_id = $1 order by created_at asc", [merchantId]);
  return res.rows.map(mapStore);
}

export async function loadInvoiceLines(db: Db, invoiceId: string): Promise<InvoiceLineRecord[]> {
  const res = await db.query(
    "select * from invoice_lines where invoice_id = $1 order by position asc",
    [invoiceId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    description: row.description,
    quantity: Number(row.quantity),
    unitPriceMinor: num(row.unit_price_minor),
    discountMinor: num(row.discount_minor),
    netMinor: num(row.net_minor),
  }));
}

async function hydrate(db: Db, row: Record<string, unknown>): Promise<InvoiceRecord> {
  const lines = await loadInvoiceLines(db, String((row as any).id));
  return mapInvoice(row as any, lines);
}

export async function getInvoiceByIdRow(db: Db, id: string, tx?: Db): Promise<InvoiceRecord | null> {
  const res = await (tx ?? db).query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id where i.id = $1`,
    [id],
  );
  const row = res.rows[0];
  if (!row) return null;
  const lines = await loadInvoiceLines(tx ?? db, id);
  return mapInvoice(row, lines);
}

export async function getInvoiceById(db: Db, actor: Actor, id: string): Promise<InvoiceRecord> {
  assertCan(actor, "invoice:read");
  const invoice = await getInvoiceByIdRow(db, id);
  if (!invoice || invoice.merchantId !== actor.merchantId || invoice.storeId !== actor.storeId) {
    throw new DomainError("FORBIDDEN", "Invoice not found in this store");
  }
  return invoice;
}

export async function listInvoices(
  db: Db,
  actor: Actor,
  filters: { status?: string; limit?: number } = {},
): Promise<InvoiceRecord[]> {
  assertCan(actor, "invoice:read");
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
  const params: unknown[] = [actor.merchantId];
  let where = "i.merchant_id = $1";
  if (actor.storeId) {
    params.push(actor.storeId);
    where += ` and i.store_id = $${params.length}`;
  }
  if (filters.status) {
    params.push(filters.status);
    where += ` and i.status = $${params.length}`;
  }
  params.push(limit);
  const res = await db.query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id
      where ${where} order by i.created_at desc limit $${params.length}`,
    params,
  );
  const invoices: InvoiceRecord[] = [];
  for (const row of res.rows) {
    invoices.push(await hydrate(db, row));
  }
  return invoices;
}

export async function createInvoiceDraft(
  db: Db,
  actor: Actor,
  input: CreateInvoiceInput,
): Promise<InvoiceRecord> {
  assertCan(actor, "invoice:create", input.storeId);
  if (actor.storeId && input.storeId !== actor.storeId) {
    throw new DomainError("FORBIDDEN", "You can only create invoices for your store");
  }
  if (input.storeId === "store_circle_testnet" && process.env.NEXT_PUBLIC_STELLAR_NETWORK !== "testnet") throw new DomainError("FORBIDDEN", "Official Circle QA workspace is restricted to Stellar Testnet.");
  if (await circleNewInvoiceBlocked(db, input.storeId)) throw new DomainError("FORBIDDEN", "New invoices use the Circle Testnet workspace. Sign in there; the legacy invoice history remains available.");
  const store = await getStore(db, input.storeId, actor.merchantId);
  const totals = calculateInvoiceTotals({
    lines: input.lines.map((l) => ({
      description: l.description,
      quantity: l.quantity,
      unitPriceMinor: BigInt(l.unitPriceMinor),
      discountMinor: BigInt(l.discountMinor ?? "0"),
    })),
    discountMinor: BigInt(input.discountMinor ?? "0"),
    taxRateBps: input.taxRateBps ?? 0,
  });

  const assetKind = store.asset.kind;
  const assetCode = store.asset.kind === "native" ? "XLM" : store.asset.code!;
  const assetIssuer = store.asset.kind === "credit" ? store.asset.issuer! : store.asset.contractId ?? null;
  const id = newOpaqueId("inv");
  const publicToken = newOpaqueId("pub");
  const dueAtMs = input.dueAt ? Date.parse(input.dueAt) : null;

  return db.transaction(async (tx) => {
    const seqRes = await tx.query<{ seq: string }>("select nextval('invoice_seq') as seq");
    const seq = num(seqRes.rows[0]!.seq);
    await tx.query(
      `insert into invoices (
        id, merchant_id, store_id, public_token, invoice_seq, status, local_currency, local_decimals,
        asset_kind, asset_code, asset_issuer, asset_decimals,
        subtotal_minor, line_discount_minor, invoice_discount_minor, taxable_minor, tax_rate_bps, tax_minor, total_minor,
        customer_name, customer_contact, notes, contract_id, due_at_ms, created_by
      ) values ($1,$2,$3,$4,$5,'draft',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)`,
      [
        id,
        actor.merchantId,
        store.id,
        publicToken,
        seq.toString(),
        input.localCurrency,
        2,
        assetKind,
        assetCode,
        assetIssuer,
        7,
        totals.subtotalMinor.toString(),
        totals.lineDiscountMinor.toString(),
        totals.invoiceDiscountMinor.toString(),
        totals.taxableMinor.toString(),
        totals.taxRateBps,
        totals.taxMinor.toString(),
        totals.totalMinor.toString(),
        input.customerName ?? null,
        input.customerContact ?? null,
        input.notes ?? null,
        store.contractId,
        dueAtMs,
        actor.userId,
      ],
    );
    for (let i = 0; i < totals.lines.length; i++) {
      const line = totals.lines[i]!;
      await tx.query(
        `insert into invoice_lines (id, invoice_id, position, description, quantity, unit_price_minor, discount_minor, net_minor)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          newId("line"),
          id,
          i,
          line.description,
          line.quantity,
          line.unitPriceMinor.toString(),
          line.discountMinor.toString(),
          line.netMinor.toString(),
        ],
      );
    }
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: store.id,
      actorUserId: actor.userId,
      action: "invoice.create",
      entityType: "invoice",
      entityId: id,
      outcome: "success",
    });
    const created = await getInvoiceByIdRow(tx, id);
    return created!;
  });
}

/** Public checkout view: strips private customer data and internal notes. */
export async function getInvoiceByPublicToken(db: Db, publicId: string): Promise<InvoiceRecord> {
  const res = await db.query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id
      where i.public_token = $1 and i.status <> 'draft'`,
    [publicId],
  );
  const row = res.rows[0];
  if (!row) throw new DomainError("VALIDATION_ERROR", "Invoice not found");
  const lines = await loadInvoiceLines(db, String(row.id));
  const invoice = mapInvoice(row, lines);
  return { ...invoice, customerName: null, customerContact: null, notes: null };
}
