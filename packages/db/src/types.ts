import {
  type InvoiceStatus,
  type AssetId,
  type Actor,
  type Role,
} from "@sottolink/domain";
import { num, optNum, bool } from "./client.js";

export interface StoreRow {
  id: string;
  merchantId: string;
  name: string;
  displayCurrency: string;
  timezone: string;
  settlementAddress: string;
  asset: AssetId;
  contractId: string | null;
  receiptFooter: string | null;
}

export interface InvoiceLineRecord {
  id: string;
  description: string;
  quantity: number;
  unitPriceMinor: bigint;
  discountMinor: bigint;
  netMinor: bigint;
}

export interface InvoiceRecord {
  id: string;
  merchantId: string;
  storeId: string;
  storeName?: string;
  publicToken: string;
  invoiceSeq: bigint;
  status: InvoiceStatus;
  localCurrency: string;
  localDecimals: number;
  asset: AssetId;
  assetDecimals: number;
  subtotalMinor: bigint;
  lineDiscountMinor: bigint;
  invoiceDiscountMinor: bigint;
  taxableMinor: bigint;
  taxRateBps: number;
  taxMinor: bigint;
  totalMinor: bigint;
  expectedAssetMinor: bigint | null;
  receivedMinor: bigint;
  late: boolean;
  customerName: string | null;
  customerContact: string | null;
  notes: string | null;
  contractId: string | null;
  dueAtMs: number | null;
  publishedAt: string | null;
  paidAtMs: number | null;
  version: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  lines: InvoiceLineRecord[];
}

export interface QuoteRecord {
  id: string;
  invoiceId: string;
  localAmountMinor: bigint;
  localDecimals: number;
  assetCode: string;
  assetDecimals: number;
  assetAmountMinor: bigint;
  rateScaled: bigint;
  rateScale: number;
  feeBps: number;
  source: string;
  observedAtMs: number;
  expiresAtMs: number;
}

export interface LedgerEventRecord {
  id: string;
  network: string;
  txHash: string;
  eventIndex: number;
  ledgerSequence: bigint;
  ledgerCloseTimeMs: bigint;
  assetKey: string;
  fromAddress: string | null;
  toAddress: string | null;
  amountMinor: bigint;
  invoiceId: string | null;
  outcome: "allocated" | "exception" | "rejected";
  outcomeReason: string | null;
  detail: string | null;
  appliedMinor: bigint;
  excessMinor: bigint;
  createdAt: string;
}

export interface ExceptionRecord {
  id: string;
  ledgerEventId: string;
  invoiceId: string | null;
  reason: string;
  amountMinor: bigint;
  excessMinor: bigint;
  detail: string;
  status: "open" | "resolved" | "dismissed";
  resolutionNote: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  txHash?: string;
}

export interface RefundRecord {
  id: string;
  merchantId: string;
  storeId: string;
  invoiceId: string;
  ledgerEventId: string;
  amountMinor: bigint;
  destination: string;
  assetCode: string;
  assetIssuer: string | null;
  reason: string;
  status: "pending_approval" | "approved" | "submitted" | "confirmed" | "rejected" | "failed";
  requestedBy: string;
  approvedBy: string | null;
  approvedAt: string | null;
  txHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReceiptRecord {
  id: string;
  publicToken: string;
  invoiceId: string;
  ledgerEventId: string;
  amountMinor: bigint;
  assetLabel: string;
  txHash: string;
  network: string;
  ledgerSequence: bigint;
  ledgerCloseTimeMs: bigint;
  issuedAtMs: bigint;
}

export interface ProductRecord {
  id: string;
  storeId: string;
  name: string;
  sku: string | null;
  priceMinor: bigint;
  active: boolean;
}

export interface ShiftRecord {
  id: string;
  storeId: string;
  cashierUserId: string;
  openingFloatMinor: bigint;
  closingCountedMinor: bigint | null;
  status: "open" | "closed";
  openedAt: string;
  closedAt: string | null;
}

export function actorFromSession(info: {
  userId: string;
  merchantId: string;
  storeId: string | null;
  role: Role;
}): Actor {
  return {
    userId: info.userId,
    merchantId: info.merchantId,
    storeId: info.storeId,
    role: info.role,
  };
}

export function mapStore(row: Record<string, any>): StoreRow {
  const kind = row.settlement_asset_kind as AssetId["kind"];
  const asset: AssetId =
    kind === "native"
      ? { kind: "native" }
      : { kind: "credit", code: row.settlement_asset_code, issuer: row.settlement_asset_issuer ?? undefined };
  return {
    id: row.id,
    merchantId: row.merchant_id,
    name: row.name,
    displayCurrency: row.display_currency,
    timezone: row.timezone ?? "Africa/Accra",
    settlementAddress: row.settlement_address,
    asset,
    contractId: row.contract_id ?? null,
    receiptFooter: row.receipt_footer ?? null,
  };
}

export function mapInvoice(row: Record<string, any>, lines: InvoiceLineRecord[] = []): InvoiceRecord {
  const kind = row.asset_kind as AssetId["kind"];
  const asset: AssetId =
    kind === "native"
      ? { kind: "native" }
      : kind === "contract"
        ? { kind: "contract", contractId: row.asset_issuer ?? undefined }
        : { kind: "credit", code: row.asset_code, issuer: row.asset_issuer ?? undefined };
  return {
    id: row.id,
    merchantId: row.merchant_id,
    storeId: row.store_id,
    storeName: row.store_name ?? undefined,
    publicToken: row.public_token,
    invoiceSeq: num(row.invoice_seq),
    status: row.status,
    localCurrency: row.local_currency,
    localDecimals: Number(row.local_decimals),
    asset,
    assetDecimals: Number(row.asset_decimals),
    subtotalMinor: num(row.subtotal_minor),
    lineDiscountMinor: num(row.line_discount_minor),
    invoiceDiscountMinor: num(row.invoice_discount_minor),
    taxableMinor: num(row.taxable_minor),
    taxRateBps: Number(row.tax_rate_bps),
    taxMinor: num(row.tax_minor),
    totalMinor: num(row.total_minor),
    expectedAssetMinor: optNum(row.expected_asset_minor),
    receivedMinor: num(row.received_minor),
    late: bool(row.late),
    customerName: row.customer_name ?? null,
    customerContact: row.customer_contact ?? null,
    notes: row.notes ?? null,
    contractId: row.contract_id ?? null,
    dueAtMs: row.due_at_ms === null || row.due_at_ms === undefined ? null : Number(row.due_at_ms),
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
    paidAtMs: row.paid_at_ms === null || row.paid_at_ms === undefined ? null : Number(row.paid_at_ms),
    version: Number(row.version),
    createdBy: row.created_by ?? null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    lines,
  };
}

export function mapLedgerEvent(row: Record<string, any>): LedgerEventRecord {
  return {
    id: row.id,
    network: row.network,
    txHash: row.tx_hash,
    eventIndex: Number(row.event_index),
    ledgerSequence: num(row.ledger_sequence),
    ledgerCloseTimeMs: num(row.ledger_close_time_ms),
    assetKey: row.asset_key,
    fromAddress: row.from_address ?? null,
    toAddress: row.to_address ?? null,
    amountMinor: num(row.amount_minor),
    invoiceId: row.invoice_id ?? null,
    outcome: row.outcome,
    outcomeReason: row.outcome_reason ?? null,
    detail: row.detail ?? null,
    appliedMinor: num(row.applied_minor),
    excessMinor: num(row.excess_minor),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function mapRefund(row: Record<string, any>): RefundRecord {
  return {
    id: row.id,
    merchantId: row.merchant_id,
    storeId: row.store_id,
    invoiceId: row.invoice_id,
    ledgerEventId: row.ledger_event_id,
    amountMinor: num(row.amount_minor),
    destination: row.destination,
    assetCode: row.asset_code,
    assetIssuer: row.asset_issuer ?? null,
    reason: row.reason,
    status: row.status,
    requestedBy: row.requested_by,
    approvedBy: row.approved_by ?? null,
    approvedAt: row.approved_at ? new Date(row.approved_at).toISOString() : null,
    txHash: row.tx_hash ?? null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export function mapQuote(row: Record<string, any>): QuoteRecord {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    localAmountMinor: num(row.local_amount_minor),
    localDecimals: Number(row.local_decimals),
    assetCode: row.asset_code,
    assetDecimals: Number(row.asset_decimals),
    assetAmountMinor: num(row.asset_amount_minor),
    rateScaled: num(row.rate_scaled),
    rateScale: Number(row.rate_scale),
    feeBps: Number(row.fee_bps),
    source: row.source,
    observedAtMs: Number(row.observed_at_ms),
    expiresAtMs: Number(row.expires_at_ms),
  };
}
