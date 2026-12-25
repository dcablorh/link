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
        title="Payments"
        subtitle="Every finalized ledger event we observed, including duplicates and exceptions. Amounts are base units (USDC has 7 decimals)."
        actions={<RunIndexerButton />}
      />
      {payments.length === 0 ? (
        <EmptyState
          title="No ledger payments yet"
          body="When a customer pays an invoice on testnet, the verified transfer appears here with its transaction hash."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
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
                        <Link href={`/invoices`} className="text-[13px] font-medium text-accent underline underline-offset-2">
                          {p.invoicePublicToken.slice(5, 12)}
                        </Link>
                      ) : (
                        <span className="text-muted">Unmatched</span>
                      )}
                    </td>
                    <td className="px-5 py-3"><Money amount={p.amountMinor} decimals={7} /></td>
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
