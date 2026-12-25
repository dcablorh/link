import { DomainError, invariant } from "./errors.js";
import { assertNonNegative, mulDivRoundHalfUp } from "./money.js";

export const INVOICE_STATUSES = [
  "draft",
  "open",
  "partially_paid",
  "paid",
  "expired",
  "cancelled",
] as const;

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export interface InvoiceLineInput {
  id?: string;
  description: string;
  quantity: number;
  unitPriceMinor: bigint;
  discountMinor?: bigint;
}

export interface InvoiceTotalsLine {
  index: number;
  description: string;
  quantity: number;
  unitPriceMinor: bigint;
  grossMinor: bigint;
  discountMinor: bigint;
  netMinor: bigint;
}

export interface InvoiceTotals {
  lines: InvoiceTotalsLine[];
  subtotalMinor: bigint;
  lineDiscountMinor: bigint;
  invoiceDiscountMinor: bigint;
  taxableMinor: bigint;
  taxRateBps: number;
  taxMinor: bigint;
  totalMinor: bigint;
}

export interface InvoiceCalculationInput {
  lines: InvoiceLineInput[];
  /** Absolute discount applied after line discounts. */
  discountMinor?: bigint;
  /** Tax rate in basis points (1/100 of a percent), 0..10000. */
  taxRateBps?: number;
}

export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceTotals {
  invariant(input.lines.length > 0, "VALIDATION_ERROR", "At least one line item is required");
  const taxRateBps = input.taxRateBps ?? 0;
  if (!Number.isInteger(taxRateBps) || taxRateBps < 0 || taxRateBps > 10000) {
    throw new DomainError("INVALID_TAX_RATE", "Tax rate must be an integer between 0 and 10000 bps");
  }

  const lines: InvoiceTotalsLine[] = input.lines.map((line, index) => {
    const description = line.description.trim();
    invariant(description.length > 0, "VALIDATION_ERROR", `Line ${index + 1}: description is required`);
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 1_000_000) {
      throw new DomainError("INVALID_QUANTITY", `Line ${index + 1}: quantity must be a whole number of at least 1`);
    }
    if (line.unitPriceMinor < 0n) {
      throw new DomainError("INVALID_AMOUNT", `Line ${index + 1}: unit price cannot be negative`);
    }
    const gross = line.unitPriceMinor * BigInt(line.quantity);
    const discount = line.discountMinor ?? 0n;
    if (discount < 0n || discount > gross) {
      throw new DomainError("INVALID_DISCOUNT", `Line ${index + 1}: discount must be between 0 and the line total`);
    }
    return {
      index,
      description,
      quantity: line.quantity,
      unitPriceMinor: line.unitPriceMinor,
      grossMinor: gross,
      discountMinor: discount,
      netMinor: gross - discount,
    };
  });

  const subtotalMinor = lines.reduce((sum, line) => sum + line.grossMinor, 0n);
  const lineDiscountMinor = lines.reduce((sum, line) => sum + line.discountMinor, 0n);
  const afterLineDiscounts = subtotalMinor - lineDiscountMinor;
  const invoiceDiscountMinor = input.discountMinor ?? 0n;
  if (invoiceDiscountMinor < 0n || invoiceDiscountMinor > afterLineDiscounts) {
    throw new DomainError("INVALID_DISCOUNT", "Invoice discount must be between 0 and the discounted subtotal");
  }
  const taxableMinor = afterLineDiscounts - invoiceDiscountMinor;
  const taxMinor = mulDivRoundHalfUp(taxableMinor, BigInt(taxRateBps), 10_000n);
  const totalMinor = taxableMinor + taxMinor;

  assertNonNegative(totalMinor, "invoice total");
  return {
    lines,
    subtotalMinor,
    lineDiscountMinor,
    invoiceDiscountMinor,
    taxableMinor,
    taxRateBps,
    taxMinor,
    totalMinor,
  };
}

const ALLOWED_TRANSITIONS: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  draft: ["open", "cancelled"],
  open: ["partially_paid", "paid", "expired", "cancelled"],
  partially_paid: ["paid", "expired"],
  expired: ["partially_paid", "paid", "cancelled"],
  paid: [],
  cancelled: [],
};

export function canTransitionInvoice(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransitionInvoice(from: InvoiceStatus, to: InvoiceStatus): void {
  if (!canTransitionInvoice(from, to)) {
    throw new DomainError("INVALID_TRANSITION", `Invoice cannot move from ${from} to ${to}`, {
      from,
      to,
    });
  }
}

/** Invoices that can still legally accept a payment (late payments on expired invoices are accepted). */
export function isPayableStatus(status: InvoiceStatus): boolean {
  return status === "open" || status === "partially_paid" || status === "expired";
}

export function assertPayableStatus(status: InvoiceStatus): void {
  if (!isPayableStatus(status)) {
    throw new DomainError("INVOICE_NOT_PAYABLE", `Invoice in status ${status} cannot accept payments`, { status });
  }
}

export function outstandingMinor(totalMinor: bigint, receivedMinor: bigint): bigint {
  return totalMinor > receivedMinor ? totalMinor - receivedMinor : 0n;
}

/** Drafts may be edited; once published (any non-draft status) edits create adjustments instead. */
export function isEditable(status: InvoiceStatus): boolean {
  return status === "draft";
}

export function assertEditable(status: InvoiceStatus): void {
  if (!isEditable(status)) {
    throw new DomainError(
      "INVALID_TRANSITION",
      "A published invoice is immutable. Create a credit note or adjustment instead.",
      { status },
    );
  }
}
