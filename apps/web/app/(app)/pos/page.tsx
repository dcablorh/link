import { can } from "@sottolink/domain";
import { circleNewInvoiceBlocked, getDb, getOpenShift, getStore, listProducts, shiftTotals } from "@sottolink/db";
import { EmptyState, PageHeader } from "@sottolink/ui";
import { PosClient } from "@/components/PosClient";
import { requireSession, sessionActor } from "@/lib/auth";

export default async function PosPage() {
  const actor = sessionActor(await requireSession());
  if (!actor.storeId || !can(actor, "pos:operate")) {
    return <EmptyState title="Point of sale access required" body="An owner or cashier assigned to this store can take payments." />;
  }
  const db = await getDb();
  if (await circleNewInvoiceBlocked(db, actor.storeId)) return <EmptyState title="New checkout uses Circle Testnet USDC" body="Sign out and use your provisioned Circle Testnet workspace. The legacy shop remains available for historical records." />;
  const [products, shift, store] = await Promise.all([
    listProducts(db, actor),
    getOpenShift(db, actor),
    getStore(db, actor.storeId, actor.merchantId),
  ]);
  const totals = shift ? await shiftTotals(db, shift) : null;

  return (
    <div>
      <PageHeader eyebrow="Sales / Cashier" title="Point of sale" />
      <PosClient
        products={products.map((product) => ({ ...product, priceMinor: product.priceMinor.toString() }))}
        shift={shift && totals ? {
          id: shift.id,
          openedAt: shift.openedAt,
          confirmedMinor: totals.confirmedMinor.toString(),
          paymentsCount: totals.paymentsCount,
        } : null}
        contractConfigured={Boolean(store.contractId)}
      />
    </div>
  );
}
