import { can } from "@sottolink/domain";
import { getDb, getDailyReport } from "@sottolink/db";
import { Card, EmptyState, LinkButton, Money, PageHeader, Stat } from "@sottolink/ui";
import { requireSession, sessionActor } from "@/lib/auth";

export default async function ReportsPage() {
  const actor = sessionActor(await requireSession());
  if (!actor.storeId || !can(actor, "report:read")) {
    return <EmptyState title="Reports access required" body="An owner or accountant assigned to this store can view reports." />;
  }
  const toMs = Date.now();
  const fromMs = toMs - 7 * 86_400_000;
  const report = await getDailyReport(await getDb(), actor, { fromMs, toMs });
  const download = new URLSearchParams({
    format: "csv",
    from: new Date(fromMs).toISOString(),
    to: new Date(toMs).toISOString(),
  });
  const asset = report.assetCode;
  return (
    <div>
      <PageHeader
        title="Daily report"
        subtitle={`Last 7 days · ${report.timezone} · Stellar Testnet`}
        actions={<LinkButton href={`/api/reports/daily?${download}`} variant="secondary">Export CSV</LinkButton>}
      />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Stat label="Settled" value={<Money amount={report.totals.settledAssetMinor} decimals={7} code={asset} />} />
        <Stat label="Refunded" value={<Money amount={report.totals.refundsAssetMinor} decimals={7} code={asset} />} />
        <Stat label="Net settled" value={<Money amount={report.totals.netAssetMinor} decimals={7} code={asset} />} />
      </div>
      {report.rows.length === 0 ? (
        <EmptyState title="No activity in this period" body="Daily totals appear as invoices are created and payments or refunds are confirmed." />
      ) : (
        <Card className="overflow-hidden"><div className="overflow-x-auto" role="region" aria-label="Daily report table" tabIndex={0}>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Daily Testnet settlement and invoice totals</caption>
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Payments</th>
                <th scope="col" className="px-4 py-3">Net settled</th>
                <th scope="col" className="px-4 py-3">Invoiced estimate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.rows.map((row) => (
                <tr key={row.date}>
                  <th scope="row" className="whitespace-nowrap px-4 py-3 font-medium">{row.date}</th>
                  <td className="px-4 py-3 tabular-nums">{row.paymentsCount}</td>
                  <td className="whitespace-nowrap px-4 py-3"><Money amount={row.netAssetMinor} decimals={7} code={asset} /></td>
                  <td className="whitespace-nowrap px-4 py-3"><Money amount={row.localInvoicedEstimateMinor} decimals={2} code={report.localCurrency} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div></Card>
      )}
    </div>
  );
}
