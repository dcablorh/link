import { can } from "@sottolink/domain";
import { getDb, listApiKeys, listWebhookEndpoints } from "@sottolink/db";
import { Card, EmptyState, PageHeader } from "@sottolink/ui";
import { DeveloperKeys } from "@/components/DeveloperKeys";
import { requireSession, sessionActor } from "@/lib/auth";

export default async function DevelopersPage() {
  const actor = sessionActor(await requireSession());
  if (!actor.storeId || !can(actor, "developer:manage")) {
    return <EmptyState title="Developer access required" body="A store owner can manage Testnet API access." />;
  }
  const db = await getDb();
  const [keys, endpoints] = await Promise.all([listApiKeys(db, actor), listWebhookEndpoints(db, actor)]);
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Workspace / Integrations" title="Developer settings" subtitle="Manage access to the SottoLink Testnet API." />
      <DeveloperKeys initialKeys={keys} />
      <Card className="p-5">
        <h2 className="font-semibold">Webhook endpoints</h2>
        {endpoints.length ? (
          <ul className="mt-2 divide-y divide-line">
            {endpoints.map((endpoint) => (
              <li key={endpoint.id} className="break-all py-2 text-sm">
                {endpoint.url} · {endpoint.active ? "Active" : "Inactive"}
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">No endpoints configured.</p>}
      </Card>
    </div>
  );
}
