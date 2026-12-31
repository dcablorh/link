import Link from "next/link";
import { can } from "@sottolink/domain";
import { Badge, Card, EmptyState, LinkButton, Money, PageHeader, Stat, StatusBadge, formatMoney } from "@sottolink/ui";
import { requireSession, sessionActor } from "@/lib/auth";
import {
  circleNewInvoiceBlocked,
  getDailyReport,
  getDb,
  getOpenShift,
  getStore,
  listExceptions,
  listInvoices,
  listPayments,
  listRefunds,
} from "@sottolink/db";
import { formatUsdc } from "@/lib/client";
import { assetCode as formatAssetCode, paymentView } from "@/lib/view";
import { assetDetails, isReviewOnly } from "@/lib/display";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  const db = await getDb();
  const blocked = await circleNewInvoiceBlocked(db, actor.storeId);
  const now = Date.now();
  const report = can(actor, "report:read") ? await getDailyReport(db, actor, { fromMs: now - 86_400_000, toMs: now + 60_000 }) : null;
  const invoices = await listInvoices(db, actor, { limit: 8 });
  const payments = (await listPayments(db, actor, 5)).map(paymentView);
  const openExceptions = (await listExceptions(db, actor)).filter((e) => e.status === "open" && !isReviewOnly(e));
  const refunds = await listRefunds(db, actor).catch(() => []);
  const pendingRefunds = refunds.filter((r) => r.status === "pending_approval" || r.status === "approved");
  const openInvoices = await listInvoices(db, actor, { limit: 200 });
  const drafts = openInvoices.filter(i => i.status === "draft");
  const outstanding = openInvoices.filter((i) => ["open", "partially_paid", "expired"].includes(i.status));
  const outstandingLocal = outstanding.reduce((sum, i) => sum + (i.totalMinor - (i.expectedAssetMinor ? (i.totalMinor * i.receivedMinor) / (i.expectedAssetMinor || 1n) : 0n)), 0n);
  const shift = session.role === "cashier" ? await getOpenShift(db, actor) : null;


  const store = actor.storeId ? await getStore(db, actor.storeId, actor.merchantId) : null;
  const assetCode = store ? formatAssetCode(store.asset) : undefined;

  return (
    <div>
      <PageHeader
        featured eyebrow="Your merchant workspace" title={`Good day, ${session.name.split(" ")[0]}`}
        subtitle={blocked ? "Legacy invoice history. New sales use the separate Circle Testnet workspace." : "See your latest invoices and verified payments."}
        actions={
          <>
            {can(actor, "invoice:create") && !blocked ? <LinkButton as={Link} href="/invoices/new" variant="primary">
              New invoice
            </LinkButton> : null}
            {can(actor, "pos:operate") && !blocked ? <LinkButton as={Link} href="/pos" variant="secondary">
              Open POS
            </LinkButton> : null}
          </>
        }
      />

      {shift ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-card border border-accent/25 bg-accent/5 px-4 py-3 text-sm">
          <span>
            <span className="font-medium">Shift open</span> since {new Date(shift.openedAt).toLocaleTimeString()}
          </span>
          <Link href="/pos" className="font-medium text-accent underline underline-offset-2">
            Go to POS
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {report ? <Stat
          emphasis label="Settled sales · last 24h"
          value={
            <span className="flex flex-wrap items-baseline gap-1">
              {formatMoney(report.totals.settledAssetMinor, 7)}
              <span className="text-sm font-medium text-muted">{report.assetCode}</span>
            </span>
          }
          hint={`${report.totals.paymentsCount} verified payment${report.totals.paymentsCount === 1 ? "" : "s"} · last 24h · ${report.assetLabel}`}
        /> : null}
        <Stat
          label="Outstanding invoices"
          value={String(outstanding.length)}
          hint={`${formatMoney(outstandingLocal, 2)} ${store?.displayCurrency ?? "GHS"} estimated value`}
        />
        {can(actor, "refund:read") ? <Stat
          label="Pending refunds"
          value={String(pendingRefunds.length)}
          hint={pendingRefunds.length === 0 ? "Nothing waiting for approval" : "Needs owner review"}
        /> : null}
        <Stat
          label="Open exceptions"
          value={String(openExceptions.length)}
          hint={openExceptions.length === 0 ? "Nothing to review" : "Payments held, not credited"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-base font-semibold">Recent invoices</h2>
            <Link href="/invoices" className="text-[13px] font-medium text-accent underline underline-offset-2">
              View all
            </Link>
          </div>
          {invoices.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No invoices yet"
                body="Create your first GHS-priced invoice. Customers pay with the configured Stellar asset."
                action={can(actor, "invoice:create") && !blocked ? <LinkButton as={Link} href="/invoices/new">Create an invoice</LinkButton> : undefined}
              />
            </div>
          ) : (
            <>
            <ul className="divide-y divide-line lg:hidden" aria-label="Recent invoices">
              {invoices.map((inv) => <li key={inv.id} className="px-5 py-3">
                <Link href={`/invoices/${inv.id}`} className="block min-h-11 rounded-ctl">
                  <div className="flex flex-wrap justify-between gap-2"><span className="font-semibold text-accent">Invoice #{inv.invoiceSeq.toString()}</span><StatusBadge status={inv.status} /></div>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-sm"><span className="min-w-0 break-words text-muted">{inv.customerName ?? "No customer name"}</span><Money amount={inv.totalMinor} decimals={inv.localDecimals} code={inv.localCurrency} className="font-semibold" /></div>
                </Link>
              </li>)}
            </ul>
            <div className="hidden overflow-x-auto lg:block" role="region" aria-label="Recent invoice table" tabIndex={0}>
              <table className="w-full text-left text-sm">
                <thead className="text-[12px] uppercase tracking-wide text-muted">
                  <tr className="border-b border-line">
                    <th className="px-5 py-2 font-medium">Invoice</th>
                    <th className="px-5 py-2 font-medium">Customer</th>
                    <th className="px-5 py-2 font-medium">Amount</th>
                    <th className="px-5 py-2 font-medium">Status</th>
                    <th className="px-5 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3">
                        <span className="font-medium">{inv.publicToken.slice(5, 13)}</span>
                        <span className="block text-[12px] text-muted">#{inv.invoiceSeq.toString()}</span>
                      </td>
                      <td className="px-5 py-3 text-muted">{inv.customerName ?? "—"}</td>
                      <td className="px-5 py-3">
                        <Money amount={inv.totalMinor} decimals={inv.localDecimals} code={inv.localCurrency} />
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/invoices/${inv.id}`} className="text-[13px] font-medium text-accent underline underline-offset-2">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </Card>

        <div className="space-y-6">
          {drafts.length > 0 && can(actor, "invoice:create") && (
            <Link href="/invoices?status=draft" className="draft-link">
              <span><strong>Continue invoicing</strong><small>{drafts.length} saved {drafts.length === 1 ? "draft" : "drafts"} in your latest {openInvoices.length} {openInvoices.length === 1 ? "invoice" : "invoices"}</small></span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-base font-semibold">Latest payments</h2>
              <Link href="/payments" className="text-[13px] font-medium text-accent underline underline-offset-2">
                Ledger
              </Link>
            </div>
            {payments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted">No verified ledger payments yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((p) => (
                  <li key={p.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm"><span className="mr-1 text-muted">Received</span><Money amount={p.amountMinor} decimals={7} code={assetDetails(p.assetKey).code} /></span>
                      <Badge tone={p.outcome === "allocated" ? "success" : p.outcome === "exception" ? "warning" : "danger"}>
                        {p.outcomeReason ?? p.outcome}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[13px]"><span className="mr-1 text-muted">Applied</span><Money amount={p.appliedMinor} decimals={7} code={assetDetails(p.assetKey).code} /></p>
                    <p className="mt-1 truncate font-mono text-[12px] text-muted" title={p.txHash}>
                      {p.txHash.slice(0, 18)}…
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold">Settlement details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Settlement asset</dt>
                <dd className="font-medium">{assetCode}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Rate source</dt>
                <dd className="max-w-[60%] truncate text-right text-[13px]" title={invoices[0] ? undefined : undefined}>
                  Sample rate
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[13px] text-muted">
              Payments are only credited after a finalized ledger event is verified against the invoice reference.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
