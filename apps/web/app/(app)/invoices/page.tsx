import Link from "next/link";
import { Badge, Card, EmptyState, LinkButton, Money, PageHeader, StatusBadge } from "@sottolink/ui";
import { requireSession, sessionActor } from "@/lib/auth";
import { getDb, listInvoices } from "@sottolink/db";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await requireSession();
  const actor = sessionActor(session);
  const { status } = await searchParams;
  const invoices = await listInvoices(await getDb(), actor, { status, limit: 100 });
  const filters = [
    { value: "", label: "All" },
    { value: "draft", label: "Draft" },
    { value: "open", label: "Open" },
    { value: "partially_paid", label: "Partially paid" },
    { value: "paid", label: "Paid" },
    { value: "expired", label: "Expired" },
    { value: "cancelled", label: "Cancelled" },
  ];

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="GHS-priced invoices with a unique Stellar payment reference each."
        actions={<LinkButton href="/invoices/new">New invoice</LinkButton>}
      />

      <div className="mb-4 flex flex-wrap gap-2" role="navigation" aria-label="Filter invoices by status">
        {filters.map((f) => {
          const active = (status ?? "") === f.value;
          return (
            <Link
              key={f.label}
              href={f.value ? `/invoices?status=${f.value}` : "/invoices"}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "inline-flex min-h-[36px] items-center rounded-full bg-accent px-3 text-[13px] font-medium text-white"
                  : "inline-flex min-h-[36px] items-center rounded-full border border-line bg-surface px-3 text-[13px] text-ink hover:bg-canvas"
              }
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {invoices.length === 0 ? (
        <EmptyState
          title={status ? `No ${status.replace("_", " ")} invoices` : "No invoices yet"}
          body="Create a GHS-priced invoice, share the checkout link or QR, and SottoLink will match the USDC payment to it automatically."
          action={<LinkButton href="/invoices/new">Create an invoice</LinkButton>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-[12px] uppercase tracking-wide text-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Due</th>
                  <th className="px-5 py-3 font-medium">Local amount</th>
                  <th className="px-5 py-3 font-medium">Received</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">
                      <Link href={`/invoices/${inv.id}`} className="font-medium text-accent underline-offset-2 hover:underline">
                        {inv.publicToken.slice(5, 13)}
                      </Link>
                      <span className="block text-[12px] text-muted">Ref #{inv.invoiceSeq.toString()}</span>
                    </td>
                    <td className="px-5 py-3 text-muted">{inv.customerName ?? "—"}</td>
                    <td className="px-5 py-3 text-muted">
                      {inv.dueAtMs ? new Date(inv.dueAtMs).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <Money amount={inv.totalMinor} decimals={inv.localDecimals} code={inv.localCurrency} />
                    </td>
                    <td className="px-5 py-3">
                      <Money amount={inv.receivedMinor} decimals={inv.assetDecimals} code={inv.asset.kind === "native" ? "XLM" : inv.asset.code ?? "USDC"} />
                      {inv.late ? (
                        <span className="ml-2">
                          <Badge tone="warning">Late</Badge>
                        </span>
                      ) : null}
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
        </Card>
      )}
    </div>
  );
}
