import Link from "next/link";
import { Badge, Card, EmptyState, LinkButton, Money, PageHeader } from "@sottolink/ui";
import { can } from "@sottolink/domain";
import { getDb, listExceptions } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { ExceptionActions } from "@/components/ExceptionActions";
import { assetDetails, isReviewOnly } from "@/lib/display";

export const dynamic = "force-dynamic";

export default async function ExceptionsPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  const exceptions = await listExceptions(await getDb(), actor);
  const open = exceptions.filter((e) => e.status === "open" && !isReviewOnly(e));
  const rejected = exceptions.filter((e) => isReviewOnly(e));
  const closed = exceptions.filter((e) => e.status !== "open");
  const canResolve = can(actor, "exception:resolve");

  return (
    <div>
      <PageHeader
        eyebrow="Settlement / Review" title="Exceptions"
        subtitle="Payments that could not be matched cleanly. Held amounts are never credited to another invoice."
      />
      {exceptions.length === 0 ? (
        <EmptyState title="No actionable exceptions" body="There are no records awaiting exception review. Unallocated or wrong-destination events may still be visible in Payments; they are not credited to another invoice." action={<LinkButton as={Link} href="/payments" variant="secondary">Review payment ledger</LinkButton>} />
      ) : (
        <div className="space-y-6">
          <section aria-label="Open exceptions">
            <h2 className="mb-2 text-base font-semibold">Open ({open.length})</h2>
            {open.length === 0 ? (
              <p className="text-sm text-muted">Nothing needs review right now.</p>
            ) : (
              <div className="space-y-3">
                {open.map((e) => (
                  <Card key={e.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="warning">{e.reason.replace(/_/g, " ")}</Badge>
                          {e.invoiceSeq ? <span className="text-[13px] text-muted">Invoice ref #{e.invoiceSeq}</span> : <span className="text-[13px] text-muted">No matched invoice</span>}
                        </div>
                        <p className="mt-2 text-sm">{e.detail}</p>
                        <p className="mt-1 text-[13px] text-muted">
                          Held amount <Money amount={e.excessMinor} decimals={7} code={assetDetails(e.assetKey).code} /> · excess <Money amount={e.excessMinor} decimals={7} code={assetDetails(e.assetKey).code} />
                        </p>
                        <p className="mt-1 text-[12px] text-muted [overflow-wrap:anywhere]">Asset: {assetDetails(e.assetKey).identity}</p>
                        {e.txHash ? <p className="mt-1 break-all font-mono text-[12px] text-muted">{e.txHash}</p> : null}
                        <p className="mt-1 text-[12px] text-muted">Observed {new Date(e.createdAt).toLocaleString()}</p>
                      </div>
                      <ExceptionActions exceptionId={e.id} canResolve={canResolve} />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
          {rejected.length > 0 ? (
            <section aria-label="Rejected payments">
              <h2 className="mb-2 text-base font-semibold">Rejected payments ({rejected.length})</h2>
              <p className="mb-3 text-sm text-muted">These payments were not credited. No review is needed; they remain here for your records.</p>
              <div className="space-y-3">
                {rejected.map((e) => (
                  <Card key={e.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="danger">{e.reason.replace(/_/g, " ")}</Badge>
                          {e.invoiceSeq ? <span className="text-[13px] text-muted">Invoice ref #{e.invoiceSeq}</span> : <span className="text-[13px] text-muted">No matched invoice</span>}
                        </div>
                        <p className="mt-2 text-sm">{e.detail}</p>
                        <p className="mt-1 text-[13px] text-muted">
                          Held amount <Money amount={e.excessMinor} decimals={7} code={assetDetails(e.assetKey).code} /> · excess <Money amount={e.excessMinor} decimals={7} code={assetDetails(e.assetKey).code} />
                        </p>
                        <p className="mt-1 text-[12px] text-muted [overflow-wrap:anywhere]">Asset: {assetDetails(e.assetKey).identity}</p>
                        {e.txHash ? <p className="mt-1 break-all font-mono text-[12px] text-muted">{e.txHash}</p> : null}
                        <p className="mt-1 text-[12px] text-muted">Observed {new Date(e.createdAt).toLocaleString()}</p>
                      </div>
                      <p className="text-[13px] text-muted">This payment was rejected and was not credited. It stays in the payment ledger.</p>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
          {closed.length > 0 ? (
            <section aria-label="Closed exceptions">
              <h2 className="mb-2 text-base font-semibold">Closed ({closed.length})</h2>
              <Card className="overflow-hidden">
                <ul className="divide-y divide-line">
                  {closed.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                      <div>
                        <Badge tone={e.status === "resolved" ? "success" : "neutral"}>{e.status}</Badge>
                        <span className="ml-2">{e.reason.replace(/_/g, " ")}</span>
                        {e.resolutionNote ? <span className="block text-[13px] text-muted">“{e.resolutionNote}”</span> : null}
                      </div>
                      <span className="text-[12px] text-muted">{e.resolvedAt ? new Date(e.resolvedAt).toLocaleString() : ""}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
