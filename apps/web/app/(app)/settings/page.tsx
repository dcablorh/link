import { can } from "@sottolink/domain";
import { getDb, getStore } from "@sottolink/db";
import { Card, EmptyState, PageHeader } from "@sottolink/ui";
import { CopyButton } from "@/components/CopyButton";
import { requireSession, sessionActor } from "@/lib/auth";
import { storeView } from "@/lib/view";

export default async function SettingsPage() {
  const actor = sessionActor(await requireSession());
  if (!actor.storeId || !can(actor, "store:manage")) {
    return <EmptyState title="Settings access required" body="A store owner can view settlement settings." />;
  }
  const store = storeView(await getStore(await getDb(), actor.storeId, actor.merchantId));
  return (
    <div>
      <PageHeader eyebrow="Workspace / Store" title="Store settings" subtitle={store.name} />
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Settlement configuration</h2>
        </div>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Display currency</dt><dd>{store.displayCurrency}</dd></div>
          <div><dt className="text-muted">Store time zone</dt><dd>{store.timezone}</dd></div>
          <div><dt className="text-muted">Network</dt><dd>Stellar Testnet</dd></div>
          <div><dt className="text-muted">Settlement asset</dt><dd>{store.assetCode}</dd></div>
          <div><dt className="text-muted">Asset issuer</dt><dd className="break-all">{store.assetIssuer ?? "Native asset"}</dd></div>
          <div className="sm:col-span-2">
            <dt className="text-muted">CAP-84 routing contract</dt>
            <dd className="break-all">{store.contractId ?? "Awaiting a routing contract"}</dd>
            {store.contractId ? <CopyButton value={store.contractId} label="Copy routing contract" /> : null}
          </div>
        </dl>
        <p className="text-sm text-muted">Settlement changes require wallet ownership verification. This workflow is pending.</p>
      </Card>
    </div>
  );
}
