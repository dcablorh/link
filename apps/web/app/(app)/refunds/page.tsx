import { Card, PageHeader } from "@sottolink/ui";
import { can } from "@sottolink/domain";
import { getDb, getStore, listPayments, listRefunds } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { refundView } from "@/lib/view";
import { refundRemaining } from "@/lib/refund-validation";
import { RefundsClient } from "@/components/RefundsClient";

export const dynamic = "force-dynamic";

export default async function RefundsPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  if (!can(actor, "refund:read")) {
    return (
      <div>
        <PageHeader eyebrow="Settlement / Refunds" title="Refunds" />
        <Card className="p-6 text-sm text-muted">Refund access is not available for this account. Ask a store owner to review any refund request.</Card>
      </div>
    );
  }
  const db = await getDb();
  const store = await getStore(db, session.storeId, session.merchantId);
  const refunds = (await listRefunds(db, actor)).map(refundView);
  const refundablePayments = (await listPayments(db, actor, 200)).filter((p) => p.invoiceId && p.appliedMinor > 0n);
  const remainingByInvoice = new Map<string, string>();
  if (refundablePayments.length > 0) {
    const result = await db.query<{ id: string; received_minor: string; committed: string }>(
      `select i.id, i.received_minor,
         coalesce((select sum(r.amount_minor) from refunds r
           where r.invoice_id = i.id
             and r.status in ('pending_approval', 'approved', 'submitted', 'confirmed')), 0) as committed
       from invoices i
       where i.merchant_id = $1 and i.store_id = $2 and i.received_minor > 0`,
      [actor.merchantId, session.storeId],
    );
    for (const row of result.rows) {
      remainingByInvoice.set(row.id, refundRemaining(String(row.received_minor), String(row.committed)));
    }
  }
  const payments = refundablePayments
    .map((p) => ({
      remainingMinor: remainingByInvoice.get(p.invoiceId!) ?? "0",
      id: p.id,
      invoiceId: p.invoiceId!,
      invoiceLabel: p.invoicePublicToken ? `Invoice ${p.invoicePublicToken.slice(5, 13)}` : "Invoice",
      appliedMinor: p.appliedMinor.toString(),
      txHash: p.txHash,
      assetCode: store.asset.kind === "native" ? "XLM" : store.asset.code ?? "USDC",
      assetIssuer: store.asset.kind === "credit" ? store.asset.issuer ?? null : null,
    }));
  const payoutEnabled =
    session.storeId !== "store_circle_testnet" && process.env.ENABLE_TESTNET_PAYOUTS === "true" && process.env.NEXT_PUBLIC_STELLAR_NETWORK !== "public";

  return (
    <div>
      <PageHeader
        eyebrow="Settlement / Refunds" title="Refunds"
        subtitle="Refunds are issued only against verified receipts, capped at the amount received and approved by the owner."
      />
      <RefundsClient
        role={session.role}
        canRequest={can(actor, "refund:create")}
        payments={payments}
        refunds={refunds}
        assetDecimals={7}
        payoutEnabled={payoutEnabled}
      />
    </div>
  );
}
