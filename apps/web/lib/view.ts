import type { InvoiceRecord, QuoteRecord, RefundRecord, LedgerEventRecord, ReceiptRecord, StoreRow } from "@sottolink/db";
import type { AssetId } from "@sottolink/domain";

export interface InvoiceView {
  id: string;
  storeId: string;
  storeName: string | null;
  publicToken: string;
  publicUrl: string;
  invoiceSeq: string;
  status: string;
  localCurrency: string;
  localDecimals: number;
  assetCode: string;
  assetKind: string;
  assetIssuer: string | null;
  assetDecimals: number;
  subtotalMinor: string;
  lineDiscountMinor: string;
  invoiceDiscountMinor: string;
  taxableMinor: string;
  taxRateBps: number;
  taxMinor: string;
  totalMinor: string;
  expectedAssetMinor: string | null;
  receivedMinor: string;
  outstandingAssetMinor: string | null;
  late: boolean;
  customerName: string | null;
  customerContact: string | null;
  notes: string | null;
  contractId: string | null;
  dueAtMs: number | null;
  publishedAt: string | null;
  paidAtMs: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  lines: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPriceMinor: string;
    discountMinor: string;
    netMinor: string;
  }>;
}

export function assetCode(asset: AssetId): string {
  return asset.kind === "native" ? "XLM" : asset.code ?? "USDC";
}

export function assetIssuerOf(asset: AssetId): string | null {
  return asset.kind === "credit" ? asset.issuer ?? null : null;
}

/** Public checkout must not serialize merchant-only customer details or internal notes. */
export function publicInvoiceView(inv: InvoiceRecord): InvoiceView {
  return invoiceView({ ...inv, customerName: null, customerContact: null, notes: null, createdBy: null });
}

export function invoiceView(inv: InvoiceRecord, baseUrl = ""): InvoiceView {
  const expected = inv.expectedAssetMinor;
  return {
    id: inv.id,
    storeId: inv.storeId,
    storeName: inv.storeName ?? null,
    publicToken: inv.publicToken,
    publicUrl: `${baseUrl}/pay/${inv.publicToken}`,
    invoiceSeq: inv.invoiceSeq.toString(),
    status: inv.status,
    localCurrency: inv.localCurrency,
    localDecimals: inv.localDecimals,
    assetCode: assetCode(inv.asset),
    assetKind: inv.asset.kind,
    assetIssuer: assetIssuerOf(inv.asset),
    assetDecimals: inv.assetDecimals,
    subtotalMinor: inv.subtotalMinor.toString(),
    lineDiscountMinor: inv.lineDiscountMinor.toString(),
    invoiceDiscountMinor: inv.invoiceDiscountMinor.toString(),
    taxableMinor: inv.taxableMinor.toString(),
    taxRateBps: inv.taxRateBps,
    taxMinor: inv.taxMinor.toString(),
    totalMinor: inv.totalMinor.toString(),
    expectedAssetMinor: expected === null ? null : expected.toString(),
    receivedMinor: inv.receivedMinor.toString(),
    outstandingAssetMinor: expected === null ? null : (expected > inv.receivedMinor ? expected - inv.receivedMinor : 0n).toString(),
    late: inv.late,
    customerName: inv.customerName,
    customerContact: inv.customerContact,
    notes: inv.notes,
    contractId: inv.contractId,
    dueAtMs: inv.dueAtMs,
    publishedAt: inv.publishedAt,
    paidAtMs: inv.paidAtMs,
    version: inv.version,
    createdAt: inv.createdAt,
    updatedAt: inv.updatedAt,
    lines: inv.lines.map((l) => ({
      id: l.id,
      description: l.description,
      quantity: l.quantity,
      unitPriceMinor: l.unitPriceMinor.toString(),
      discountMinor: l.discountMinor.toString(),
      netMinor: l.netMinor.toString(),
    })),
  };
}

export interface QuoteView {
  id: string;
  assetAmountMinor: string;
  localAmountMinor: string;
  localCurrency: string;
  assetCode: string;
  localDecimals: number;
  assetDecimals: number;
  rateLabel: string;
  feeBps: number;
  source: string;
  observedAtMs: number;
  expiresAtMs: number;
}

export function quoteView(quote: QuoteRecord, localCurrency = "GHS"): QuoteView {
  const rateMajor = Number(quote.rateScaled) / 10 ** quote.rateScale;
  return {
    id: quote.id,
    assetAmountMinor: quote.assetAmountMinor.toString(),
    localAmountMinor: quote.localAmountMinor.toString(),
    localCurrency,
    assetCode: quote.assetCode,
    localDecimals: quote.localDecimals,
    assetDecimals: quote.assetDecimals,
    rateLabel: `1 ${localCurrency} = ${rateMajor.toFixed(6)} ${quote.assetCode}`,
    feeBps: quote.feeBps,
    source: quote.source,
    observedAtMs: quote.observedAtMs,
    expiresAtMs: quote.expiresAtMs,
  };
}

export interface RefundView {
  id: string;
  invoiceId: string;
  ledgerEventId: string;
  amountMinor: string;
  destination: string;
  assetCode: string;
  assetIssuer: string | null;
  reason: string;
  status: string;
  requestedBy: string;
  approvedBy: string | null;
  txHash: string | null;
  createdAt: string;
}

export function refundView(refund: RefundRecord): RefundView {
  return {
    id: refund.id,
    invoiceId: refund.invoiceId,
    ledgerEventId: refund.ledgerEventId,
    amountMinor: refund.amountMinor.toString(),
    destination: refund.destination,
    assetCode: refund.assetCode,
    assetIssuer: refund.assetIssuer,
    reason: refund.reason,
    status: refund.status,
    requestedBy: refund.requestedBy,
    approvedBy: refund.approvedBy,
    txHash: refund.txHash,
    createdAt: refund.createdAt,
  };
}

export interface PaymentView {
  id: string;
  invoiceId: string | null;
  invoicePublicToken: string | null;
  txHash: string;
  network: string;
  eventIndex: number;
  ledgerSequence: string;
  ledgerCloseTimeMs: string;
  assetKey: string;
  fromAddress: string | null;
  toAddress: string | null;
  amountMinor: string;
  appliedMinor: string;
  excessMinor: string;
  outcome: string;
  outcomeReason: string | null;
  detail: string | null;
  createdAt: string;
}

export function paymentView(row: LedgerEventRecord & { invoicePublicToken?: string | null }): PaymentView {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    invoicePublicToken: row.invoicePublicToken ?? null,
    txHash: row.txHash,
    network: row.network,
    eventIndex: row.eventIndex,
    ledgerSequence: row.ledgerSequence.toString(),
    ledgerCloseTimeMs: row.ledgerCloseTimeMs.toString(),
    assetKey: row.assetKey,
    fromAddress: row.fromAddress,
    toAddress: row.toAddress,
    amountMinor: row.amountMinor.toString(),
    appliedMinor: row.appliedMinor.toString(),
    excessMinor: row.excessMinor.toString(),
    outcome: row.outcome,
    outcomeReason: row.outcomeReason,
    detail: row.detail,
    createdAt: row.createdAt,
  };
}

export function storeView(store: StoreRow) {
  return {
    id: store.id,
    name: store.name,
    displayCurrency: store.displayCurrency,
    timezone: store.timezone,
    settlementAddress: store.settlementAddress,
    contractId: store.contractId,
    assetCode: assetCode(store.asset),
    assetIssuer: assetIssuerOf(store.asset),
    assetKind: store.asset.kind,
    receiptFooter: store.receiptFooter,
  };
}

export function receiptView(receipt: ReceiptRecord) {
  return {
    id: receipt.id,
    publicToken: receipt.publicToken,
    invoiceId: receipt.invoiceId,
    amountMinor: receipt.amountMinor.toString(),
    assetLabel: receipt.assetLabel,
    txHash: receipt.txHash,
    network: receipt.network,
    ledgerSequence: receipt.ledgerSequence.toString(),
    ledgerCloseTimeMs: receipt.ledgerCloseTimeMs.toString(),
    issuedAtMs: receipt.issuedAtMs.toString(),
  };
}
