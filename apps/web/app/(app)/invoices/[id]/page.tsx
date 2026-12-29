import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  Money,
  Notice,
  PageHeader,
  StatusBadge,
  formatMoney,
} from "@sottolink/ui";
import { can, DomainError } from "@sottolink/domain";
import {
  getDb,
  getInvoiceById,
  listLatestQuote,
  listPayments,
  listReceiptsForInvoice,
} from "@sottolink/db";
import { encodeMuxedContractAddress } from "@sottolink/stellar";
import { requireSession, sessionActor } from "@/lib/auth";
import { invoiceView, paymentView, quoteView, receiptView } from "@/lib/view";
import { InvoiceActions } from "@/components/InvoiceActions";
import { QuotePanel } from "@/components/QuotePanel";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const actor = sessionActor(session);
  const { id } = await params;
  const db = await getDb();
  let invoice;
  try {
    invoice = await getInvoiceById(db, actor, id);
  } catch (err) {
    if (err instanceof DomainError) {
      return (
        <div>
          <PageHeader
            eyebrow="Sales / Invoice detail"
            title="Invoice not found"
            actions={
              <Link
                href="/invoices"
                className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-accent hover:bg-cloud"
              >
                ← Invoices
              </Link>
            }
          />
          <Card className="p-6">
            <EmptyState
              title="We could not find this invoice"
              body="This invoice does not exist in your store or may have been created in a different environment."
              action={<LinkButton as={Link} href="/invoices">Back to invoices</LinkButton>}
            />
          </Card>
        </div>
      );
    }
    throw err;
  }
  const view = invoiceView(invoice);
  const quoteRecord = await listLatestQuote(db, invoice.id);
  const quote = quoteRecord ? quoteView(quoteRecord, invoice.localCurrency) : null;
  const receipts = (await listReceiptsForInvoice(db, invoice.id)).map(receiptView);
  const payments = (await listPayments(db, actor, 200))
    .filter((p) => p.invoiceId === invoice.id)
    .map(paymentView);
  const canWrite = can(actor, "invoice:create");

  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host") ?? "localhost:3000";
  const proto = head.get("x-forwarded-proto") ?? "http";
  const baseUrl = `${proto}://${host}`;
  const payable = ["open", "partially_paid"].includes(invoice.status);
  const publicUrl = payable ? `${baseUrl}/pay/${invoice.publicToken}` : null;
  const qr = publicUrl ? await QRCode.toDataURL(publicUrl, { width: 240, margin: 1 }) : null;

  let wAddress: string | null = null;
  let routingError: string | null = null;
  if (invoice.contractId && payable) {
    try {
      wAddress = encodeMuxedContractAddress(invoice.contractId, invoice.invoiceSeq);
    } catch {
      routingError = "The store routing contract is invalid. Update it in Settings.";
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Sales / Invoice detail" title={`Invoice ${invoice.publicToken.slice(5, 13)}`}
        subtitle={`Reference #${invoice.invoiceSeq.toString()} · Created ${new Date(invoice.createdAt).toLocaleString()}`}
        actions={
          <>
            <Link href="/invoices" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-accent hover:bg-cloud">← Invoices</Link>
            <StatusBadge status={invoice.status} />
            {invoice.late ? <Badge tone="warning">Late payment</Badge> : null}
          </>
        }
      />

      {routingError ? (
        <div className="mb-4">
          <Notice tone="warning">{routingError}</Notice>
        </div>
      ) : null}
      {!invoice.contractId ? (
        <div className="mb-4">
          <Notice tone="warning">
            No routing contract is configured for this store. Set it in Settings before publishing.
          </Notice>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card className="p-5">
            <h2 className="text-base font-semibold">Invoice summary</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[13px] text-muted">Customer</dt>
                <dd className="mt-0.5 text-sm">{invoice.customerName ?? "Not provided"}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Due</dt>
                <dd className="mt-0.5 text-sm">{invoice.dueAtMs ? new Date(invoice.dueAtMs).toLocaleDateString() : "On receipt"}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Local total</dt>
                <dd className="mt-0.5 text-sm">
                  <Money amount={invoice.totalMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} />
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">Received (verified)</dt>
                <dd className="mt-0.5 text-sm">
                  <Money amount={invoice.receivedMinor} decimals={invoice.assetDecimals} code={view.assetCode} />
                </dd>
              </div>
            </dl>

            <ul aria-label="Invoice line items" className="mt-5 divide-y divide-line border-y border-line lg:hidden">
              {invoice.lines.map((line) => <li key={line.id} className="py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="min-w-0 break-words text-sm font-semibold">{line.description}</p><Money amount={line.netMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} className="text-sm font-semibold" /></div>
                <p className="mt-1 text-xs text-muted">{line.quantity} × <Money amount={line.unitPriceMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} />{line.discountMinor > 0n ? <> · Discount <Money amount={line.discountMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} /></> : null}</p>
              </li>)}
            </ul>
            <div className="mt-5 hidden overflow-x-auto lg:block" role="region" aria-label="Invoice line items table" tabIndex={0}>
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="text-[12px] uppercase tracking-wide text-muted">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-medium">Item</th>
                    <th className="py-2 pr-3 font-medium">Qty</th>
                    <th className="py-2 pr-3 font-medium">Unit price</th>
                    <th className="py-2 pr-3 font-medium">Discount</th>
                    <th className="py-2 text-right font-medium">Net</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines.map((line) => (
                    <tr key={line.id} className="border-b border-line last:border-0">
                      <td className="py-2 pr-3">{line.description}</td>
                      <td className="py-2 pr-3 tabular-nums">{line.quantity}</td>
                      <td className="py-2 pr-3"><Money amount={line.unitPriceMinor} decimals={invoice.localDecimals} /></td>
                      <td className="py-2 pr-3"><Money amount={line.discountMinor} decimals={invoice.localDecimals} /></td>
                      <td className="py-2 text-right"><Money amount={line.netMinor} decimals={invoice.localDecimals} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd><Money amount={invoice.subtotalMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} /></dd></div>
              <div className="flex justify-between"><dt className="text-muted">Discounts</dt><dd>− <Money amount={invoice.lineDiscountMinor + invoice.invoiceDiscountMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} /></dd></div>
              <div className="flex justify-between"><dt className="text-muted">Tax ({invoice.taxRateBps / 100}%)</dt><dd><Money amount={invoice.taxMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} /></dd></div>
              <div className="flex justify-between border-t border-line pt-1 font-semibold"><dt>Total</dt><dd><Money amount={invoice.totalMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} /></dd></div>
            </dl>
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-base font-semibold">Ledger activity</h2>
              <Link href="/payments" className="text-[13px] font-medium text-accent underline underline-offset-2">All payments</Link>
            </div>
            {payments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">
                No ledger events for this invoice yet. Payments appear here only after a finalized transaction is verified.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((p) => (
                  <li key={p.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone={p.outcome === "allocated" ? "success" : p.outcome === "exception" ? "warning" : "danger"}>
                          {p.outcomeReason ?? p.outcome}
                        </Badge>
                        <Money amount={p.amountMinor} decimals={invoice.assetDecimals} code={view.assetCode} />
                        {p.appliedMinor !== p.amountMinor ? (
                          <span className="text-[12px] text-muted">
                            applied <Money amount={p.appliedMinor} decimals={invoice.assetDecimals} />
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[12px] text-muted">
                        Ledger {p.ledgerSequence} · {new Date(Number(p.ledgerCloseTimeMs)).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 break-all font-mono text-[12px] text-muted">{p.txHash}</p>
                    {p.detail ? <p className="mt-1 text-[13px] text-warn">{p.detail}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {receipts.length > 0 ? (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-base font-semibold">Receipts</h2>
              </div>
              <ul className="divide-y divide-line">
                {receipts.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                    <div>
                      <Money amount={r.amountMinor} decimals={invoice.assetDecimals} code={view.assetCode} />
                      <span className="ml-2 text-[12px] text-muted">Ledger {r.ledgerSequence}</span>
                    </div>
                    <Link href={`/receipt/${r.publicToken}`} className="text-[13px] font-medium text-accent underline underline-offset-2">
                      Open receipt
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <div className="min-w-0 space-y-6">
          <Card className="p-5">
            <h2 className="text-base font-semibold">Payment link</h2>
            {invoice.status === "draft" ? (
              <div className="mt-3">
                <EmptyState
                  title="Draft invoice"
                  body="Publish the invoice to generate its payment link and CAP-84 routing address."
                />
              </div>
            ) : !payable ? (
              <div className="mt-3">
                <EmptyState
                  title={invoice.status === "paid" ? "Payment complete" : "Payment link closed"}
                  body={invoice.status === "paid" ? "This invoice is already paid. Share the verified receipt rather than requesting payment again." : "This invoice cannot accept new payments. Do not send the old payment link, routing address or QR code."}
                />
                {invoice.status === "paid" ? <LinkButton href={`/pay/${invoice.publicToken}`} variant="secondary" className="mt-3 w-full">View customer payment status</LinkButton> : null}
              </div>
            ) : (
              <>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt="QR code for the invoice payment link" className="mx-auto mt-3 h-[200px] w-[200px] rounded-ctl border border-line" />
                ) : null}
                <div className="mt-3 space-y-2 text-[13px]">
                  <p className="break-all rounded-ctl bg-canvas p-2 font-mono text-[12px]" aria-label="Payment link">
                    {publicUrl}
                  </p>
                  {wAddress ? (
                    <div>
                      <p className="text-muted">CAP-84 routing address (W…)</p>
                      <p className="break-all rounded-ctl bg-canvas p-2 font-mono text-[12px]">{wAddress}</p>
                    </div>
                  ) : null}
                </div>
                <div className="mt-4">
                  <InvoiceActions
                    invoiceId={invoice.id}
                    status={invoice.status}
                    publicUrl={publicUrl}
                    wAddress={wAddress}
                    canWrite={canWrite}
                  />
                </div>
              </>
            )}
            {!payable && ["draft", "expired"].includes(invoice.status) ? (
              <div className="mt-4">
                <InvoiceActions invoiceId={invoice.id} status={invoice.status} publicUrl={null} wAddress={null} canWrite={canWrite} />
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold">Checkout quote</h2>
            <div className="mt-3">
              <QuotePanel invoiceId={invoice.id} quote={quote} payable={payable} canWrite={canWrite} />
            </div>
            {payable && quote ? (
              <div className="mt-4">
                <LinkButton href={`/pay/${invoice.publicToken}`} variant="secondary" className="w-full">
                  Open customer checkout
                </LinkButton>
              </div>
            ) : null}
          </Card>

          {invoice.customerContact ? (
            <Card className="p-5">
              <h2 className="text-base font-semibold">Private details</h2>
              <p className="mt-2 text-sm text-muted">Customer contact</p>
              <p className="text-sm">{invoice.customerContact}</p>
              <p className="mt-2 text-[12px] text-muted">Hidden from public checkout and receipts.</p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
