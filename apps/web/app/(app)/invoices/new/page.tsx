import Link from "next/link";
import { circleNewInvoiceBlocked, getStore, getDb } from "@sottolink/db";
import { can } from "@sottolink/domain";
import { EmptyState, LinkButton } from "@sottolink/ui";
import { requireSession, sessionActor } from "@/lib/auth";
import { InvoiceComposer } from "./composer";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const session = await requireSession();
  if (!can(sessionActor(session), "invoice:create")) {
    return <EmptyState title="Invoice creation access required" body="Your role can view invoices but cannot create them." action={<LinkButton as={Link} href="/invoices" variant="secondary">Back to invoices</LinkButton>} />;
  }
  const db = await getDb();
  if (await circleNewInvoiceBlocked(db, session.storeId)) return <EmptyState title="New invoices use Circle Testnet USDC" body="Sign out and use your provisioned Circle Testnet workspace. Previously published invoices remain accessible here." action={<LinkButton as={Link} href="/invoices" variant="secondary">Back to invoices</LinkButton>} />;
  const store = await getStore(db, session.storeId, session.merchantId);
  return <InvoiceComposer storeId={store.id} currency={store.displayCurrency} />;
}
