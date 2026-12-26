import { PageHeader } from "@sottolink/ui";
import { getContractId, getDb, getOpenShift, getStore, listProducts, shiftTotals } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { PosClient } from "@/components/PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  const db = await getDb();
  const [products, openShift, store] = await Promise.all([
    listProducts(db, actor, false),
    getOpenShift(db, actor),
    getStore(db, session.storeId, session.merchantId),
  ]);

  let shiftInfo: {
    id: string;
    openedAt: string;
    confirmedMinor: string;
    paymentsCount: number;
  } | null = null;

  if (openShift) {
    const totals = await shiftTotals(db, openShift);
    shiftInfo = {
      id: openShift.id,
      openedAt: openShift.openedAt,
      confirmedMinor: totals.confirmedMinor.toString(),
      paymentsCount: totals.paymentsCount,
    };
  }

  const contractConfigured = Boolean(store.contractId || getContractId());

  return (
    <div>
      <PageHeader
        title="Point of Sale"
        subtitle="Fast counter checkout with locked quotes and CAP-84 W-address QR codes."
      />
      <PosClient
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          priceMinor: p.priceMinor.toString(),
          active: p.active,
        }))}
        shift={shiftInfo}
        contractConfigured={contractConfigured}
      />
    </div>
  );
}
