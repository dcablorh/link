import { parseAmountToMinor } from "./client";
import type { DraftLine } from "./work-drafts";

export const MAX_INVOICE_LINES = 100;
export const MAX_INVOICE_QUANTITY = 1_000_000;

interface PreviewLine {
  gross: bigint;
  discount: bigint;
  net: bigint;
}

export function previewInvoice(lines: DraftLine[], invoiceDiscount: string, taxRate: string) {
  const result = {
    lines: [] as Array<PreviewLine | null>, subtotal: 0n, discount: 0n, tax: 0n, total: 0n,
    errors: {} as Record<string, string>,
    error: null as string | null,
  };
  const invalid = (field: string, message: string, prefix = "") => {
    result.errors[field] = message;
    result.error ??= prefix + message;
  };
  if (lines.length < 1 || lines.length > MAX_INVOICE_LINES) invalid("lines", "Use between 1 and 100 line items.");
  for (const [i, line] of lines.entries()) {
    const prefix = `Line ${i + 1}: `;
    const qty = Number(line.quantity);
    const unit = parseAmountToMinor(line.unitPrice);
    const discount = line.discount.trim() === "" ? "0" : parseAmountToMinor(line.discount);
    let valid = true;
    if (!line.description.trim() || line.description.trim().length > 200) {
      invalid(`desc-${line.key}`, "Enter a description (up to 200 characters).", prefix); valid = false;
    }
    if (!/^\d+$/.test(line.quantity.trim()) || !Number.isSafeInteger(qty) || qty < 1 || qty > MAX_INVOICE_QUANTITY) {
      invalid(`qty-${line.key}`, "Enter a whole quantity from 1 to 1,000,000.", prefix); valid = false;
    }
    if (unit === null) {
      invalid(`price-${line.key}`, "Enter a valid price, e.g. 180 or 180.50.", prefix); valid = false;
    }
    if (discount === null) {
      invalid(`disc-${line.key}`, "Enter a valid discount, with up to two decimal places.", prefix); valid = false;
    } else if (unit !== null && Number.isSafeInteger(qty) && qty > 0 && BigInt(discount) > BigInt(unit) * BigInt(qty)) {
      invalid(`disc-${line.key}`, "Discount cannot exceed the line total.", prefix); valid = false;
    }
    if (!valid) {
      result.lines.push(null);
      continue;
    }
    const gross = BigInt(unit!) * BigInt(qty);
    const disc = BigInt(discount!);
    result.subtotal += gross;
    result.discount += disc;
    result.lines.push({ gross, discount: disc, net: gross - disc });
  }
  const invDisc = invoiceDiscount.trim() === "" ? "0" : parseAmountToMinor(invoiceDiscount);
  if (invDisc === null) invalid("invoiceDiscount", "Enter a valid invoice discount, with up to two decimal places.");
  const taxMinor = parseAmountToMinor(taxRate);
  const taxBps = taxMinor === null ? NaN : Number(taxMinor);
  if (!Number.isInteger(taxBps) || taxBps < 0 || taxBps > 10000) invalid("taxRate", "Enter a tax rate between 0 and 100%, with up to two decimal places.");
  if (!result.error) {
    const invoiceDisc = BigInt(invDisc!);
    if (invoiceDisc > result.subtotal - result.discount) {
      invalid("invoiceDiscount", "Invoice discount cannot exceed the discounted subtotal.");
    } else {
      const taxable = result.subtotal - result.discount - invoiceDisc;
      result.tax = (taxable * BigInt(taxBps) + 5000n) / 10000n;
      result.total = taxable + result.tax;
      result.discount += invoiceDisc;
    }
  }
  return result;
}
