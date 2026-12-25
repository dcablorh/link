import { getStore, getDb } from "@sottolink/db";
import { requireSession } from "@/lib/auth";
import { InvoiceComposer } from "./composer";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const session = await requireSession();
  const db = await getDb();
  const store = await getStore(db, session.storeId, session.merchantId);
  return <InvoiceComposer storeId={store.id} currency={store.displayCurrency} />;
}
