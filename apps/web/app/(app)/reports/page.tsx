import { Card, EmptyState, LinkButton, Money, Notice, PageHeader, Stat } from "@sottolink/ui";
import { assertCan, DomainError } from "@sottolink/domain";
import { getDailyReport, getDb } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  try {
    assertCan(actor, "report:read", session.storeId);
  } catch (err) {
    return (
      <div>
        <PageHeader title="Reports" />
        <Card className="p-6 text-sm text-muted">
          {err instanceof DomainError ? err.message : "You do not have access to reports."}
        </Card>
      </div>
    );
  }

  const now = Date.now();
  const fromMs = now - 7 * 86_400_000;
  const report = await getDailyReport(await getDb(), actor, { fromMs, toMs: now + 60_000 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily reconciliation report"
        subtitle={`Last 7 days · Timezone: ${report.timezone}`}
        actions={
          <LinkButton href="/api/reports/daily?format=csv" variant="secondary">
            Download CSV
          </LinkButton>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Settled (verified)"
          value={<Money amount={report.totals.settledAssetMinor} decimals={7} code={report.assetCode} />}
          hint={`${report.totals.paymentsCount} verified payment(s)`}
        />
        <Stat
          label="Confirmed refunds"
          value={<Money amount={report.totals.refundsAssetMinor} decimals={7} code={report.assetCode} />}
          hint="On-chain confirmed"
        />
        <Stat
          label="Net settled"
          value={<Money amount={report.totals.netAssetMinor} decimals={7} code={report.assetCode} />}
          hint="Settled minus confirmed refunds"
        />
        <Stat
          label="Local invoiced (est.)"
          value={<Money amount={report.totals.localInvoicedEstimateMinor} decimals={2} code={report.localCurrency} />}
          hint={`${report.totals.invoicesPaid} of ${report.totals.invoicesCreated} paid`}
        />
      </div>

      <Notice tone="neutral">{report.notes}</Notice>

      {report.rows.length === 0 ? (
        <EmptyState
          title="No activity in the last 7 days"
          body="Create an invoice and settle a Stellar testnet payment to populate the daily reconciliation table."
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-line bg-canvas text-[12px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Settled</th>
                <th className="px-4 py-3 font-medium">Refunds</th>
                <th className="px-4 py-3 font-medium">Net</th>
                <th className="px-4 py-3 font-medium">Payments</th>
                <th className="px-4 py-3 font-medium">Invoices (paid / created)</th>
                <th className="px-4 py-3 font-medium">Local est.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.rows.map((row) => (
                <tr key={row.date}>
                  <td className="px-4 py-3 font-mono text-[13px]">{row.date}</td>
                  <td className="px-4 py-3">
                    <Money amount={row.settledAssetMinor} decimals={7} code={report.assetCode} />
                  </td>
                  <td className="px-4 py-3">
                    <Money amount={row.refundsAssetMinor} decimals={7} code={report.assetCode} />
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    <Money amount={row.netAssetMinor} decimals={7} code={report.assetCode} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">{row.paymentsCount}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {row.invoicesPaid} / {row.invoicesCreated}
                  </td>
                  <td className="px-4 py-3">
                    <Money amount={row.localInvoicedEstimateMinor} decimals={2} code={report.localCurrency} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
