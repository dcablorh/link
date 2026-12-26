"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Notice, PageHeader, inputClass } from "@sottolink/ui";
import { ApiError, apiSend, formatGhs, parseAmountToMinor } from "@/lib/client";

interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  unitPrice: string;
  discount: string;
}

function blankLine(key: number): DraftLine {
  return { key, description: "", quantity: "1", unitPrice: "", discount: "" };
}

interface PreviewLine {
  description: string;
  net: bigint;
  gross: bigint;
  discount: bigint;
}

function preview(lines: DraftLine[], invoiceDiscount: string, taxRate: string) {
  const result: { lines: PreviewLine[]; subtotal: bigint; discount: bigint; tax: bigint; total: bigint; error: string | null } = {
    lines: [],
    subtotal: 0n,
    discount: 0n,
    tax: 0n,
    total: 0n,
    error: null,
  };
  let lineDiscounts = 0n;
  let subtotal = 0n;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]!;
    const unit = parseAmountToMinor(l.unitPrice);
    const qty = Number(l.quantity);
    const disc = l.discount.trim() === "" ? "0" : parseAmountToMinor(l.discount);
    if (!l.description.trim()) {
      result.error = `Line ${i + 1}: add a description`;
      break;
    }
    if (!Number.isInteger(qty) || qty < 1) {
      result.error = `Line ${i + 1}: quantity must be a whole number of at least 1`;
      break;
    }
    if (unit === null) {
      result.error = `Line ${i + 1}: enter a valid price (e.g. 180 or 180.50)`;
      break;
    }
    if (disc === null) {
      result.error = `Line ${i + 1}: enter a valid discount`;
      break;
    }
    const unitMinor = BigInt(unit);
    const gross = unitMinor * BigInt(qty);
    const discountMinor = BigInt(disc);
    if (discountMinor > gross) {
      result.error = `Line ${i + 1}: discount cannot exceed the line total`;
      break;
    }
    subtotal += gross;
    lineDiscounts += discountMinor;
    result.lines.push({ description: l.description, gross, discount: discountMinor, net: gross - discountMinor });
  }
  const invDisc = invoiceDiscount.trim() === "" ? "0" : parseAmountToMinor(invoiceDiscount);
  if (invDisc === null) {
    result.error = "Enter a valid invoice discount";
  }
  const taxMinor = parseAmountToMinor(taxRate);
  const taxBps = taxMinor === null ? NaN : Number(taxMinor);
  if (!Number.isInteger(taxBps) || taxBps < 0 || taxBps > 10000) {
    result.error = "Tax rate must be between 0 and 100%, with up to two decimal places";
  }
  result.subtotal = subtotal;
  result.discount = lineDiscounts;
  if (!result.error) {
    const invDiscountMinor = BigInt(invDisc ?? "0");
    if (invDiscountMinor > subtotal - lineDiscounts) {
      result.error = "Invoice discount cannot exceed the discounted subtotal";
    } else {
      const taxable = subtotal - lineDiscounts - invDiscountMinor;
      const tax = (taxable * BigInt(taxBps) + 5000n) / 10000n;
      result.tax = tax;
      result.total = taxable + tax;
      result.discount = lineDiscounts + invDiscountMinor;
    }
  }
  return result;
}

export function InvoiceComposer({ storeId, currency }: { storeId: string; currency: string }) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [taxRate, setTaxRate] = useState("0");
  const [invoiceDiscount, setInvoiceDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const nextKey = useRef(2);
  const [lines, setLines] = useState<DraftLine[]>([blankLine(1)]);
  const [error, setError] = useState<string | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const [pending, setPending] = useState<"draft" | "publish" | null>(null);

  const calc = useMemo(() => preview(lines, invoiceDiscount, taxRate), [lines, invoiceDiscount, taxRate]);

  function updateLine(key: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  async function save(publish: boolean) {
    if (savedDraftId || pending) return;
    setError(null);
    if (calc.error) {
      setError(calc.error);
      return;
    }
    if (lines.some((l) => !l.description.trim() || !l.unitPrice.trim())) {
      setError("Each line needs a description and a price.");
      return;
    }
    setPending(publish ? "publish" : "draft");
    try {
      const payload = {
        storeId,
        customerName: customerName.trim() || undefined,
        customerContact: customerContact.trim() || undefined,
        localCurrency: currency,
        lines: lines.map((l) => ({
          description: l.description.trim(),
          quantity: Number(l.quantity),
          unitPriceMinor: parseAmountToMinor(l.unitPrice)!,
          discountMinor: l.discount.trim() ? parseAmountToMinor(l.discount)! : "0",
        })),
        discountMinor: invoiceDiscount.trim() ? parseAmountToMinor(invoiceDiscount)! : "0",
        taxRateBps: Number(parseAmountToMinor(taxRate)),
        dueAt: dueAt ? new Date(dueAt + "T23:59:00").toISOString() : undefined,
        notes: notes.trim() || undefined,
      };
      const created = await apiSend<{ invoice: { id: string } }>("/api/invoices", "POST", payload);
      if (publish) {
        setSavedDraftId(created.invoice.id);
        try {
          await apiSend(`/api/invoices/${created.invoice.id}/publish`, "POST");
        } catch {
          setError("The invoice was saved. Its publish status could not be confirmed. Open the saved invoice to check before retrying.");
          setPending(null);
          return;
        }
      }
      router.push(`/invoices/${created.invoice.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the invoice. Your input is preserved.");
      setPending(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Sales / Compose" title="New invoice"
        subtitle="Prices are in GHS. Totals are calculated in exact integer minor units."
        actions={
          <Link href="/invoices" className="text-[13px] font-medium text-accent underline underline-offset-2">
            Back to invoices
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name (optional)" htmlFor="customerName">
              <input id="customerName" className={inputClass} value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Akua Mensah" maxLength={120} />
            </Field>
            <Field label="Customer contact (optional, private)" htmlFor="customerContact" hint="Never shown on the public checkout link.">
              <input id="customerContact" className={inputClass} value={customerContact} onChange={(e) => setCustomerContact(e.target.value)} placeholder="Email or phone" maxLength={254} />
            </Field>
          </div>

          <h2 className="mt-6 text-base font-semibold">Line items</h2>
          <p className="mt-1 text-sm text-muted">Add the goods or services, quantity and price. The summary updates as you type.</p>
          <div className="mt-3 space-y-3">
            {lines.map((line, idx) => {
              const p = calc.lines[idx];
              return (
                <fieldset key={line.key} className="rounded-card border border-line p-3">
                  <legend className="px-1 text-[12px] font-medium text-muted">Line {idx + 1}</legend>
                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-12">
                    <div className="col-span-2 xl:col-span-5">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`desc-${line.key}`}>Description</label>
                      <input id={`desc-${line.key}`} className={inputClass} value={line.description} onChange={(e) => updateLine(line.key, { description: e.target.value })} placeholder="Kente tote bag" maxLength={200} />
                    </div>
                    <div className="xl:col-span-2">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`qty-${line.key}`}>Qty</label>
                      <input id={`qty-${line.key}`} className={inputClass} inputMode="numeric" value={line.quantity} onChange={(e) => updateLine(line.key, { quantity: e.target.value })} />
                    </div>
                    <div className="xl:col-span-2">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`price-${line.key}`}>Unit price ({currency})</label>
                      <input id={`price-${line.key}`} className={inputClass} inputMode="decimal" value={line.unitPrice} onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })} placeholder="180.00" />
                    </div>
                    <div className="xl:col-span-3">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`disc-${line.key}`}>Discount ({currency})</label>
                      <input id={`disc-${line.key}`} className={inputClass} inputMode="decimal" value={line.discount} onChange={(e) => updateLine(line.key, { discount: e.target.value })} placeholder="0.00" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[13px]">
                    <span className="text-muted">
                      Line total: <span className="tabular-nums text-ink">{p ? `${formatGhs(p.net.toString())} ${currency}` : "—"}</span>
                    </span>
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                        className="min-h-11 rounded-ctl px-2 text-danger hover:bg-danger/5"
                        aria-label={`Remove line ${idx + 1}`}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </fieldset>
              );
            })}
          </div>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => { const line = blankLine(nextKey.current++); setLines((prev) => [...prev, line]); }}>
            + Add line item
          </Button>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Field label={`Invoice discount (${currency})`} htmlFor="invoiceDiscount">
              <input id="invoiceDiscount" className={inputClass} inputMode="decimal" value={invoiceDiscount} onChange={(e) => setInvoiceDiscount(e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Tax rate (%)" htmlFor="taxRate" hint="Enter a percentage, e.g. 12.5. Use 0 for no tax.">
              <input id="taxRate" className={inputClass} inputMode="decimal" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
            </Field>
            <Field label="Due date (optional)" htmlFor="dueAt">
              <input id="dueAt" type="date" className={inputClass} value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Internal notes (optional, never public)" htmlFor="notes">
              <textarea id="notes" className={inputClass + " min-h-[72px] py-2"} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
            </Field>
          </div>
        </Card>

        <div>
          <Card className="sticky top-20 p-5">
            <h2 className="text-base font-semibold">Invoice summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatGhs(calc.subtotal.toString())} {currency}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Discounts</dt>
                <dd className="tabular-nums">− {formatGhs(calc.discount.toString())} {currency}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tax ({Number(taxRate) || 0}%)</dt>
                <dd className="tabular-nums">{formatGhs(calc.tax.toString())} {currency}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatGhs(calc.total.toString())} {currency}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[13px] text-muted">
              The Stellar payment amount is locked with a quote at checkout, using the disclosed reference rate.
            </p>
            {error ? (
              <div className="mt-4">
                <Notice tone="danger">{error}</Notice>
              </div>
            ) : null}
            {!error && calc.error ? <p className="mt-3 rounded-ctl bg-cloud p-3 text-sm text-muted">Complete the invoice fields to calculate the final total.</p> : null}
            <div className="mt-5 space-y-2">
              <Button className="w-full" disabled={pending !== null || savedDraftId !== null} onClick={() => save(true)}>
                {pending === "publish" ? "Publishing…" : "Create & publish"}
              </Button>
              <Button variant="secondary" className="w-full" disabled={pending !== null || savedDraftId !== null} onClick={() => save(false)}>
                {pending === "draft" ? "Saving…" : "Save as draft"}
              </Button>
            </div>
            {savedDraftId && pending === null ? <Link href={`/invoices/${savedDraftId}`} className="mt-3 flex min-h-11 items-center justify-center rounded-full bg-cloud px-4 font-semibold text-accent">Open saved invoice →</Link> : null}
            <p className="mt-3 text-[12px] text-muted">
              Publishing requires the store routing contract. Published invoices are immutable; edits create adjustments.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
