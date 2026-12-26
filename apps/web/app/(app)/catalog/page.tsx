import { PageHeader } from "@sottolink/ui";
import { can } from "@sottolink/domain";
import { getDb, getStore, listProducts } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  const db = await getDb();
  const [products, store] = await Promise.all([
    listProducts(db, actor, true),
    getStore(db, session.storeId, session.merchantId),
  ]);

  return (
    <div>
      <PageHeader
        title="Catalog"
        subtitle="Store items available in Cashier POS and quick invoices."
      />
      <CatalogClient
        initialProducts={products.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          priceMinor: p.priceMinor.toString(),
          active: p.active,
        }))}
        canManage={can(actor, "catalog:manage")}
        currency={store.displayCurrency}
        decimals={2}
      />
    </div>
  );
}
