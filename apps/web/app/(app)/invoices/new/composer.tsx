"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Notice, PageHeader, inputClass } from "@sottolink/ui";
import { ApiError, apiSend, formatGhs, parseAmountToMinor } from "@/lib/client";

import { useWorkspaceWork } from "@/components/WorkspaceWork";
import { blankInvoiceWork, blankLine, hasUnsavedInvoice, type DraftLine, type InvoiceWork } from "@/lib/work-drafts";
import { MAX_INVOICE_LINES, previewInvoice } from "@/lib/invoice-preview";

export function InvoiceComposer({ storeId, currency }: { storeId: string; currency: string }) {
  const router = useRouter();
  const { invoice, setInvoice, sessionCurrent, invoiceBusy: pending, startInvoice, finishInvoice } = useWorkspaceWork();
  const { customerName, customerContact, dueAt, taxRate, invoiceDiscount, notes, lines, savedDraftId, uncertain } = invoice;
  const setValue = <K extends keyof InvoiceWork>(field: K, value: InvoiceWork[K]) => setInvoice(prev => ({ ...prev, [field]: value }));
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const focusLineAfterRemoval = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (focusLineAfterRemoval.current === null) return;
    document.getElementById(`desc-${focusLineAfterRemoval.current}`)?.focus();
    focusLineAfterRemoval.current = null;
  }, [lines]);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const calc = useMemo(() => previewInvoice(lines, invoiceDiscount, taxRate), [lines, invoiceDiscount, taxRate]);
  const dirty = hasUnsavedInvoice(invoice);
  const disabled = pending !== null || savedDraftId !== null || uncertain;
  function updateLine(key: number, patch: Partial<DraftLine>) {
    setInvoice(prev => ({ ...prev, lines: prev.lines.map(line => line.key === key ? { ...line, ...patch } : line) }));
    setError(null);
  }
  function fieldError(id: string, value: string) {
    return calc.errors[id] && (value !== "" || touched[id]) ? calc.errors[id] : undefined;
  }
  function validationProps(id: string, value: string) {
    const invalid = fieldError(id, value);
    return { "aria-invalid": invalid ? true : undefined, "aria-describedby": invalid ? `${id}-error` : undefined, onBlur: () => setTouched(prev => ({ ...prev, [id]: true })) };
  }
  function validationMessage(id: string, value: string) {
    const message = fieldError(id, value);
    return message ? <p id={`${id}-error`} className="mt-1 text-[13px] text-danger">{message}</p> : null;
  }
  const money = (value: bigint) => calc.error ? "—" : `${formatGhs(value.toString())} ${currency}`;

  async function save(publish: boolean) {
    if (savedDraftId || uncertain || pending || calc.error || (publish && calc.total <= 0n)) return;
    if (!sessionCurrent()) { setError("Your sign-in changed. Reopen the workspace before saving."); return; }
    if (!startInvoice(publish ? "publish" : "draft")) return;
    setError(null);
    // Preserve the uncertainty marker in workspace memory if the user navigates
    // away during creation. A known server ID must never create a second draft.
    setValue("uncertain", true);
    let createdId: string | null = null;
    try {
      const payload = {
        storeId, customerName: customerName.trim() || undefined, customerContact: customerContact.trim() || undefined,
        localCurrency: currency,
        lines: lines.map((l) => ({ description: l.description.trim(), quantity: Number(l.quantity), unitPriceMinor: parseAmountToMinor(l.unitPrice)!, discountMinor: l.discount.trim() ? parseAmountToMinor(l.discount)! : "0" })),
        discountMinor: invoiceDiscount.trim() ? parseAmountToMinor(invoiceDiscount)! : "0",
        taxRateBps: Number(parseAmountToMinor(taxRate)),
        dueAt: dueAt ? new Date(dueAt + "T23:59:00").toISOString() : undefined,
        notes: notes.trim() || undefined,
      };
      const created = await apiSend<{ invoice: { id: string } }>("/api/invoices", "POST", payload);
      createdId = created.invoice.id;
      // Clear private input once server creation is confirmed, retaining only a
      // recovery link for the follow-on publish step.
      if (sessionCurrent()) setInvoice({ ...blankInvoiceWork(), savedDraftId: createdId });
      if (publish) {
        if (!sessionCurrent()) return;
        try { await apiSend(`/api/invoices/${createdId}/publish`, "POST"); }
        catch {
          if (mounted.current) setError("The invoice was saved. Its publish status could not be confirmed. Open the saved invoice to check before retrying.");
          return;
        }
      }
      if (!sessionCurrent()) return;
      setInvoice(blankInvoiceWork());
      if (mounted.current) { router.push(`/invoices/${createdId}`); router.refresh(); }
    } catch (err) {
      if (!sessionCurrent()) return;
      // A transport/5xx result can leave a created record behind. Do not invite
      // automatic retry. Known validation/access failures can be edited safely.
      if (!createdId && err instanceof ApiError && err.status >= 400 && err.status < 500) setValue("uncertain", false);
      if (mounted.current) setError(err instanceof ApiError ? err.message : "Could not confirm the invoice was saved.");
    } finally {
      finishInvoice();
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
      {dirty && !savedDraftId ? <div className="mb-4"><Notice tone="neutral">Unsaved invoice stays here while you move between workspace pages. Save as draft before refreshing or leaving; private customer details are not saved to browser storage.</Notice></div> : null}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-4 sm:p-5 lg:col-span-2"><fieldset disabled={disabled} className="min-w-0">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer name (optional)" htmlFor="customerName">
              <input id="customerName" className={inputClass} value={customerName} onChange={(e) => setValue("customerName", e.target.value)} placeholder="e.g. Akua Mensah" maxLength={120} />
            </Field>
            <Field label="Customer contact (optional, private)" htmlFor="customerContact" hint="Never shown on the public checkout link.">
              <input id="customerContact" className={inputClass} value={customerContact} onChange={(e) => setValue("customerContact", e.target.value)} placeholder="Email or phone" maxLength={254} />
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
                      <input id={`desc-${line.key}`} className={inputClass} {...validationProps(`desc-${line.key}`, line.description)} value={line.description} onChange={(e) => updateLine(line.key, { description: e.target.value })} placeholder="Kente tote bag" maxLength={200} />
                      {validationMessage(`desc-${line.key}`, line.description)}
                    </div>
                    <div className="xl:col-span-2">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`qty-${line.key}`}>Qty</label>
                      <input id={`qty-${line.key}`} className={inputClass} {...validationProps(`qty-${line.key}`, line.quantity)} inputMode="numeric" value={line.quantity} onChange={(e) => updateLine(line.key, { quantity: e.target.value })} />
                      {validationMessage(`qty-${line.key}`, line.quantity)}
                    </div>
                    <div className="xl:col-span-2">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`price-${line.key}`}>Unit price ({currency})</label>
                      <input id={`price-${line.key}`} className={inputClass} {...validationProps(`price-${line.key}`, line.unitPrice)} inputMode="decimal" value={line.unitPrice} onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })} placeholder="180.00" />
                      {validationMessage(`price-${line.key}`, line.unitPrice)}
                    </div>
                    <div className="xl:col-span-3">
                      <label className="mb-1 block text-[13px] font-medium" htmlFor={`disc-${line.key}`}>Discount ({currency})</label>
                      <input id={`disc-${line.key}`} className={inputClass} {...validationProps(`disc-${line.key}`, line.discount)} inputMode="decimal" value={line.discount} onChange={(e) => updateLine(line.key, { discount: e.target.value })} placeholder="0.00" />
                      {validationMessage(`disc-${line.key}`, line.discount)}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[13px]">
                    <span className="text-muted">
                      Line total: <span className="tabular-nums text-ink">{p ? `${formatGhs(p.net.toString())} ${currency}` : "—"}</span>
                    </span>
                    {lines.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          focusLineAfterRemoval.current = (lines[idx + 1] ?? lines[idx - 1])?.key ?? null;
                          setInvoice(prev => ({ ...prev, lines: prev.lines.filter(l => l.key !== line.key) }));
                        }}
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
          <Button variant="secondary" size="sm" className="mt-3" disabled={lines.length >= MAX_INVOICE_LINES} onClick={() => setInvoice(prev => ({ ...prev, lines: [...prev.lines, blankLine(Math.max(...prev.lines.map(l => l.key)) + 1)] }))}>
            + Add line item
          </Button>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Field label={`Invoice discount (${currency})`} htmlFor="invoiceDiscount">
              <input id="invoiceDiscount" className={inputClass} {...validationProps("invoiceDiscount", invoiceDiscount)} inputMode="decimal" value={invoiceDiscount} onChange={(e) => setValue("invoiceDiscount", e.target.value)} placeholder="0.00" />
              {validationMessage("invoiceDiscount", invoiceDiscount)}
            </Field>
            <Field label="Tax rate (%)" htmlFor="taxRate" hint="Enter a percentage, e.g. 12.5. Use 0 for no tax.">
              <input id="taxRate" className={inputClass} {...validationProps("taxRate", taxRate)} inputMode="decimal" value={taxRate} onChange={(e) => setValue("taxRate", e.target.value)} />
              {validationMessage("taxRate", taxRate)}
            </Field>
            <Field label="Due date (optional)" htmlFor="dueAt">
              <input id="dueAt" type="date" className={inputClass} value={dueAt} onChange={(e) => setValue("dueAt", e.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Internal notes (optional, never public)" htmlFor="notes">
              <textarea id="notes" className={inputClass + " min-h-[72px] py-2"} value={notes} onChange={(e) => setValue("notes", e.target.value)} maxLength={500} />
            </Field>
          </div>
          </fieldset>
        </Card>

        <div>
          <Card className="sticky top-20 p-5">
            <h2 className="text-base font-semibold">Invoice summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{money(calc.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Discounts</dt>
                <dd className="tabular-nums">− {money(calc.discount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Tax ({Number(taxRate) || 0}%)</dt>
                <dd className="tabular-nums">{money(calc.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{money(calc.total)}</dd>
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
            {!savedDraftId && calc.error ? <p className="mt-3 rounded-ctl bg-cloud p-3 text-sm text-muted" aria-live="polite">{calc.error} Totals are unavailable until the fields are valid.</p> : null}
            {!savedDraftId && !calc.error && calc.total === 0n ? <p className="mt-3 text-sm text-muted">A positive total is required to publish an invoice. You can still save it as a draft.</p> : null}
            {uncertain && pending === null && !savedDraftId ? <div className="mt-3 space-y-2"><Notice tone="warning">The previous creation request may already have been accepted. Check invoice history before creating another invoice.</Notice><Link href="/invoices" className="block text-sm font-semibold text-accent underline">Check invoice history</Link><Button variant="secondary" className="w-full" onClick={() => setValue("uncertain", false)}>I checked; allow editing again</Button></div> : null}
            <div className="mt-5 space-y-2">
              <Button className="w-full" disabled={disabled || Boolean(calc.error) || calc.total <= 0n} onClick={() => save(true)}>
                {pending === "publish" ? "Publishing…" : "Create & publish"}
              </Button>
              <Button variant="secondary" className="w-full" disabled={disabled || Boolean(calc.error)} onClick={() => save(false)}>
                {pending === "draft" ? "Saving…" : "Save as draft"}
              </Button>
            </div>
            {savedDraftId && pending === null ? <div className="mt-3 space-y-2"><Link href={`/invoices/${savedDraftId}`} className="flex min-h-11 items-center justify-center rounded-full bg-cloud px-4 font-semibold text-accent">Open saved invoice →</Link><Button variant="secondary" className="w-full" onClick={() => { setInvoice(blankInvoiceWork()); setError(null); }}>Compose a different invoice</Button></div> : null}
            <p className="mt-3 text-[12px] text-muted">
              Publishing requires the store routing contract. Published invoices are immutable; edits create adjustments.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
