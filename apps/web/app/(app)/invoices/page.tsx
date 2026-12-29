import Link from "next/link";
import { can } from "@sottolink/domain";
import { Badge, Card, EmptyState, LinkButton, Money, PageHeader, StatusBadge } from "@sottolink/ui";
import { requireSession, sessionActor } from "@/lib/auth";
import { circleNewInvoiceBlocked, getDb, listInvoices } from "@sottolink/db";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await requireSession();
  const actor = sessionActor(session);
  const db = await getDb();
  const blocked = await circleNewInvoiceBlocked(db, actor.storeId);
  const canCreate = can(actor, "invoice:create") && !blocked;
  const { status } = await searchParams;
  const invoices = await listInvoices(db, actor, { status, limit: 100 });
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
        eyebrow="Sales / Invoices" title="Invoices"
        subtitle={blocked ? "Legacy invoice history. New invoices use the separate Circle Testnet workspace." : "GHS-priced invoices with a unique Stellar payment reference each."}
        actions={canCreate ? <LinkButton as={Link} href="/invoices/new">New invoice</LinkButton> : undefined}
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
                  ? "inline-flex min-h-11 items-center rounded-full bg-accent px-3 text-[13px] font-medium text-white"
                  : "inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 text-[13px] text-ink hover:bg-canvas"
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
          body={status ? "No invoices match this status. Choose another filter to see more results." : "Invoices will appear here when they are created."}
          action={status ? <LinkButton as={Link} href="/invoices" variant="secondary">Clear filter</LinkButton> : canCreate ? <LinkButton as={Link} href="/invoices/new">Create an invoice</LinkButton> : undefined}
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line lg:hidden" aria-label="Invoices">
            {invoices.map((inv) => (
              <li key={inv.id} className="p-4">
                <Link href={`/invoices/${inv.id}`} className="block min-h-11 rounded-ctl">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-accent">Invoice #{inv.invoiceSeq.toString()}</span>
                    <StatusBadge status={inv.status} />
                  </div>
                  <p className="mt-1 break-words text-sm text-muted">{inv.customerName ?? "No customer name"}</p>
                  <dl className="mt-3 grid grid-cols-2 gap-3 rounded-ctl bg-cloud p-3 text-sm">
                    <div className="min-w-0"><dt className="text-xs text-muted">Local total</dt><dd className="mt-1 font-semibold"><Money amount={inv.totalMinor} decimals={inv.localDecimals} code={inv.localCurrency} /></dd></div>
                    <div className="min-w-0"><dt className="text-xs text-muted">Received</dt><dd className="mt-1 font-semibold"><Money amount={inv.receivedMinor} decimals={inv.assetDecimals} code={inv.asset.kind === "native" ? "XLM" : inv.asset.code ?? "USDC"} /></dd></div>
                  </dl>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted"><span>Due {inv.dueAtMs ? new Date(inv.dueAtMs).toLocaleDateString() : "on receipt"}</span>{inv.late && <Badge tone="warning">Late</Badge>}<span className="font-medium text-accent">View invoice →</span></div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto lg:block" role="region" aria-label="Invoice table" tabIndex={0}>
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
