import {
  assertCan,
  assertEditable,
  assertTransitionInvoice,
  calculateInvoiceTotals,
  createQuote as createDomainQuote,
  DomainError,
  mulDivRoundHalfUp,
  type Actor,
  type CreateInvoiceInput,
} from "@sottolink/domain";
import type { Db } from "./client.js";
import { audit, newId } from "./auth.js";
import { getFxRate } from "./config.js";
import { circleNewInvoiceBlocked } from "./circle-workspace.js";
import { getInvoiceById, getInvoiceByIdRow, getInvoiceByPublicToken, loadInvoiceLines } from "./invoices.js";
import { mapInvoice, mapQuote, type InvoiceRecord, type QuoteRecord } from "./types.js";

export async function updateInvoiceDraft(
  db: Db,
  actor: Actor,
  invoiceId: string,
  input: CreateInvoiceInput,
): Promise<InvoiceRecord> {
  assertCan(actor, "invoice:create");
  const existing = await getInvoiceById(db, actor, invoiceId);
  assertEditable(existing.status);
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
  return db.transaction(async (tx) => {
    const updated = await tx.query(
      `update invoices set subtotal_minor=$1, line_discount_minor=$2, invoice_discount_minor=$3,
         taxable_minor=$4, tax_rate_bps=$5, tax_minor=$6, total_minor=$7,
         customer_name=$8, customer_contact=$9, notes=$10, version=version+1, updated_at=now()
       where id=$11 and version=$12 and status='draft' returning id`,
      [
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
        invoiceId,
        existing.version,
      ],
    );
    if (updated.rows.length === 0) {
      throw new DomainError("INVALID_TRANSITION", "Invoice was modified by someone else. Reload and try again.");
    }
    await tx.query("delete from invoice_lines where invoice_id = $1", [invoiceId]);
    for (let i = 0; i < totals.lines.length; i++) {
      const line = totals.lines[i]!;
      await tx.query(
        `insert into invoice_lines (id, invoice_id, position, description, quantity, unit_price_minor, discount_minor, net_minor)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          newId("line"),
          invoiceId,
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
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "invoice.update_draft",
      entityType: "invoice",
      entityId: invoiceId,
      outcome: "success",
    });
    return (await getInvoiceByIdRow(tx, invoiceId))!;
  });
}

export async function publishInvoice(db: Db, actor: Actor, invoiceId: string): Promise<InvoiceRecord> {
  assertCan(actor, "invoice:create");
  const existing = await getInvoiceById(db, actor, invoiceId);
  if (await circleNewInvoiceBlocked(db, existing.storeId)) throw new DomainError("FORBIDDEN", "New payment links use the Circle Testnet workspace. Existing published invoice history is unchanged.");
  assertTransitionInvoice(existing.status, "open");
  if (!existing.contractId) {
    throw new DomainError(
      "VALIDATION_ERROR",
      "Set the SottoLink routing contract for this store before publishing invoices.",
    );
  }
  const zeroMessage = "Only an invoice with a total above zero can be published.";
  if (existing.totalMinor <= 0n) {
    throw new DomainError("VALIDATION_ERROR", zeroMessage);
  }
  return db.transaction(async (tx) => {
    const res = await tx.query(
      `update invoices set status='open', published_at=now(), updated_at=now(), version=version+1
        where id=$1 and status='draft' and version=$2 and total_minor > 0 returning id`,
      [invoiceId, existing.version],
    );
    if (res.rows.length === 0) {
      throw new DomainError("INVALID_TRANSITION", "Invoice was modified by someone else. Reload and try again.");
    }
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "invoice.publish",
      entityType: "invoice",
      entityId: invoiceId,
      outcome: "success",
    });
    return (await getInvoiceByIdRow(tx, invoiceId))!;
  });
}

export async function cancelInvoice(db: Db, actor: Actor, invoiceId: string): Promise<InvoiceRecord> {
  assertCan(actor, "invoice:create");
  const existing = await getInvoiceById(db, actor, invoiceId);
  assertTransitionInvoice(existing.status, "cancelled");
  if (existing.receivedMinor > 0n) {
    throw new DomainError("INVALID_TRANSITION", "Invoices with received payments cannot be cancelled");
  }
  return db.transaction(async (tx) => {
    await tx.query(
      `update invoices set status='cancelled', updated_at=now(), version=version+1 where id=$1 and version=$2`,
      [invoiceId, existing.version],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "invoice.cancel",
      entityType: "invoice",
      entityId: invoiceId,
      outcome: "success",
    });
    return (await getInvoiceByIdRow(tx, invoiceId))!;
  });
}

export interface QuoteWithAttempt {
  quote: QuoteRecord;
  attemptId: string;
  reused: boolean;
}

/**
 * Returns the locked quote for the current checkout attempt. A new quote is only
 * minted when none exists, when the previous one expired and the customer consented
 * to refresh, or when the customer explicitly asks for a refresh.
 */
export async function createQuoteForInvoice(
  db: Db,
  input: { invoiceId?: string; publicToken?: string; consentToRefresh?: boolean; nowMs?: number },
): Promise<QuoteWithAttempt> {
  const nowMs = input.nowMs ?? Date.now();
  const invoice = input.invoiceId
    ? await getInvoiceByIdRow(db, input.invoiceId)
    : await getInvoiceByPublicToken(db, input.publicToken ?? "");
  if (!invoice) throw new DomainError("VALIDATION_ERROR", "Invoice not found");
  if (!["open", "partially_paid", "expired"].includes(invoice.status)) {
    throw new DomainError("INVOICE_NOT_PAYABLE", `Invoice is ${invoice.status} and cannot be quoted`);
  }
  if (!invoice.contractId) {
    throw new DomainError("VALIDATION_ERROR", "Payment routing is not configured for this invoice");
  }
  if (invoice.expectedAssetMinor !== null && invoice.expectedAssetMinor - invoice.receivedMinor <= 0n) {
    throw new DomainError("INVOICE_NOT_PAYABLE", "This invoice is already fully covered by locked quotes");
  }

  return db.transaction(async (tx) => {
    const latestRes = await tx.query(
      "select * from quotes where invoice_id = $1 order by created_at desc limit 1",
      [invoice.id],
    );
    const latest = latestRes.rows[0] ? mapQuote(latestRes.rows[0]) : null;
    if (latest && latest.expiresAtMs > nowMs && !input.consentToRefresh) {
      const attempt = await tx.query(
        "select id from payment_attempts where invoice_id = $1 and quote_id = $2 order by created_at desc limit 1",
        [invoice.id, latest.id],
      );
      return { quote: latest, attemptId: String(attempt.rows[0]?.id ?? newId("att")), reused: true };
    }
    if (latest && latest.expiresAtMs <= nowMs && !input.consentToRefresh) {
      throw new DomainError("QUOTE_EXPIRED", "Your quote expired. Refresh the rate to continue.", {
        expiresAtMs: latest.expiresAtMs,
        nowMs,
      });
    }

    const fx = getFxRate();
    const outstandingAsset =
      invoice.expectedAssetMinor === null ? null : invoice.expectedAssetMinor - invoice.receivedMinor;
    const expectedTotal = invoice.expectedAssetMinor;
    const localAmountMinor =
      expectedTotal !== null && outstandingAsset !== null && expectedTotal > 0n
        ? mulDivRoundHalfUp(invoice.totalMinor, outstandingAsset, expectedTotal)
        : invoice.totalMinor;
    if (localAmountMinor <= 0n) {
      throw new DomainError("INVOICE_NOT_PAYABLE", "Nothing remains to be paid");
    }
    const fxQuote = createDomainQuote({
      id: newId("qte"),
      localCurrency: invoice.localCurrency,
      localAmountMinor,
      localDecimals: invoice.localDecimals,
      assetCode: invoice.asset.kind === "native" ? "XLM" : invoice.asset.code ?? "USDC",
      assetDecimals: invoice.assetDecimals,
      rateScaled: fx.rateScaled,
      rateScale: fx.rateScale,
      feeBps: fx.feeBps,
      ttlSeconds: fx.ttlSeconds,
      nowMs,
      source: fx.source,
    });
    const quote: QuoteRecord = { ...fxQuote, invoiceId: invoice.id };
    await tx.query(
      `insert into quotes (id, invoice_id, local_amount_minor, local_decimals, asset_code, asset_decimals,
         asset_amount_minor, rate_scaled, rate_scale, fee_bps, source, observed_at_ms, expires_at_ms)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        quote.id,
        invoice.id,
        quote.localAmountMinor.toString(),
        quote.localDecimals,
        quote.assetCode,
        quote.assetDecimals,
        quote.assetAmountMinor.toString(),
        quote.rateScaled.toString(),
        quote.rateScale,
        quote.feeBps,
        quote.source,
        quote.observedAtMs,
        quote.expiresAtMs,
      ],
    );
    const attemptId = newId("att");
    await tx.query(
      "insert into payment_attempts (id, invoice_id, quote_id, status, expires_at_ms) values ($1,$2,$3,'awaiting_payment',$4)",
      [attemptId, invoice.id, quote.id, quote.expiresAtMs],
    );
    const newExpected = invoice.receivedMinor + quote.assetAmountMinor;
    await tx.query(
      "update invoices set expected_asset_minor=$1, updated_at=now(), version=version+1 where id=$2",
      [newExpected.toString(), invoice.id],
    );
    return { quote, attemptId, reused: false };
  });
}

export async function listQuotes(db: Db, invoiceId: string): Promise<QuoteRecord[]> {
  const res = await db.query("select * from quotes where invoice_id = $1 order by created_at desc limit 20", [invoiceId]);
  return res.rows.map(mapQuote);
}

export async function listLatestQuote(db: Db, invoiceId: string): Promise<QuoteRecord | null> {
  const res = await db.query("select * from quotes where invoice_id = $1 order by created_at desc limit 1", [invoiceId]);
  return res.rows[0] ? mapQuote(res.rows[0]) : null;
}

export async function hydrateInvoiceById(db: Db, invoiceId: string): Promise<InvoiceRecord | null> {
  const res = await db.query(
    `select i.*, s.name as store_name from invoices i join stores s on s.id = i.store_id where i.id = $1`,
    [invoiceId],
  );
  const row = res.rows[0];
  if (!row) return null;
  const lines = await loadInvoiceLines(db, invoiceId);
  return mapInvoice(row, lines);
}
