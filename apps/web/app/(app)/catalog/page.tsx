import { can } from "@sottolink/domain";
import { getDb, listProducts } from "@sottolink/db";
import { EmptyState, PageHeader } from "@sottolink/ui";
import { CatalogClient } from "@/components/CatalogClient";
import { requireSession, sessionActor } from "@/lib/auth";

export default async function CatalogPage() {
  const actor = sessionActor(await requireSession());
  if (!actor.storeId || !can(actor, "catalog:manage")) {
    return <EmptyState title="Catalog access required" body="An owner or cashier assigned to this store can manage products." />;
  }
  const products = await listProducts(await getDb(), actor, true);
  return (
    <div>
      <PageHeader eyebrow="Sales / Products" title="Catalog" subtitle="Manage the products available at the point of sale." />
      <CatalogClient storeId={actor.storeId} products={products.map((p) => ({ ...p, priceMinor: p.priceMinor.toString() }))} />
    </div>
  );
}
