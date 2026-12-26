import Link from "next/link";
import { Badge, Card, EmptyState, Money, PageHeader } from "@sottolink/ui";
import { getDb, listPayments } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { paymentView } from "@/lib/view";
import { RunIndexerButton } from "@/components/RunIndexerButton";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  const payments = (await listPayments(await getDb(), actor, 100)).map(paymentView);

  return (
    <div>
      <PageHeader
        eyebrow="Settlement / Ledger" title="Payments"
        subtitle="Every finalized ledger event we observed, including duplicates and exceptions. The amount received and amount applied are displayed separately in Stellar asset units."
        actions={<RunIndexerButton />}
      />
      {payments.length === 0 ? (
        <EmptyState
          title="No ledger payments yet"
          body="When a customer pays an invoice on testnet, the verified transfer appears here with its transaction hash."
        />
      ) : (
        <Card className="overflow-hidden">
          <ul aria-label="Payment records" className="divide-y divide-line xl:hidden">
            {payments.map((p) => <li key={p.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={p.outcome === "allocated" ? "success" : p.outcome === "exception" ? "warning" : "danger"}>{p.outcomeReason ?? p.outcome}</Badge>{p.invoiceId && p.invoicePublicToken ? <Link href={`/invoices/${p.invoiceId}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">View invoice →</Link> : <span className="text-sm text-muted">Unmatched</span>}</div>
              <dl className="mt-2 grid grid-cols-2 gap-3 rounded-ctl bg-cloud p-3 text-sm"><div className="min-w-0"><dt className="text-xs text-muted">Received</dt><dd className="mt-1 font-semibold"><Money amount={p.amountMinor} decimals={7} /></dd></div><div className="min-w-0"><dt className="text-xs text-muted">Applied</dt><dd className="mt-1 font-semibold"><Money amount={p.appliedMinor} decimals={7} /></dd></div></dl>
              <p className="mt-2 break-all text-xs text-muted">Asset: {p.assetKey === "native" ? "XLM" : p.assetKey}</p>
              <details className="mt-2 rounded-ctl border border-line px-3"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Transaction details</summary><p className="break-all pb-2 font-mono text-xs">{p.txHash}</p><p className="pb-3 text-xs text-muted">{p.network} · Ledger {p.ledgerSequence} · Event {p.eventIndex}<br/>{new Date(Number(p.ledgerCloseTimeMs)).toLocaleString()}</p></details>
            </li>)}
          </ul>
          <div className="hidden overflow-x-auto xl:block" role="region" aria-label="Payments table" tabIndex={0}>
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="text-[12px] uppercase tracking-wide text-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-3 font-medium">Outcome</th>
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-5 py-3 font-medium">Received</th>
                  <th className="px-5 py-3 font-medium">Applied</th>
                  <th className="px-5 py-3 font-medium">Transaction</th>
                  <th className="px-5 py-3 font-medium">Ledger time</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0 align-top">
                    <td className="px-5 py-3">
                      <Badge tone={p.outcome === "allocated" ? "success" : p.outcome === "exception" ? "warning" : "danger"}>
                        {p.outcomeReason ?? p.outcome}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      {p.invoicePublicToken ? (
                        <Link href={p.invoiceId ? `/invoices/${p.invoiceId}` : "/invoices"} className="text-[13px] font-medium text-accent underline underline-offset-2">
                          {p.invoicePublicToken.slice(5, 12)}
                        </Link>
                      ) : (
                        <span className="text-muted">Unmatched</span>
                      )}
                    </td>
                    <td className="px-5 py-3"><Money amount={p.amountMinor} decimals={7} /><span className="block max-w-44 break-all text-xs text-muted">{p.assetKey === "native" ? "XLM" : p.assetKey}</span></td>
                    <td className="px-5 py-3"><Money amount={p.appliedMinor} decimals={7} /></td>
                    <td className="max-w-[220px] px-5 py-3">
                      <span className="block break-all font-mono text-[12px]" title={p.txHash}>{p.txHash}</span>
                      <span className="text-[12px] text-muted">
                        {p.network} · ledger {p.ledgerSequence} · event {p.eventIndex}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[13px] text-muted">{new Date(Number(p.ledgerCloseTimeMs)).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
