import { Card, PageHeader } from "@sottolink/ui";
import { assertCan, DomainError } from "@sottolink/domain";
import { getDb, listApiKeys, listWebhookEndpoints } from "@sottolink/db";
import { requireSession, sessionActor } from "@/lib/auth";
import { DevelopersClient } from "@/components/DevelopersClient";

export const dynamic = "force-dynamic";

export default async function DevelopersPage() {
  const session = await requireSession();
  const actor = sessionActor(session);
  try {
    assertCan(actor, "developer:manage", session.storeId);
  } catch (err) {
    return (
      <div>
        <PageHeader title="Developers" />
        <Card className="p-6 text-sm text-muted">
          {err instanceof DomainError ? err.message : "Only the store owner can manage API keys and webhooks."}
        </Card>
      </div>
    );
  }

  const db = await getDb();
  const [keys, webhooks] = await Promise.all([
    listApiKeys(db, actor),
    listWebhookEndpoints(db, actor),
  ]);

  return (
    <div>
      <PageHeader
        title="Developers"
        subtitle="Scoped bearer API keys and HMAC-SHA256 signed webhook deliveries."
      />
      <DevelopersClient
        initialKeys={keys.map((k) => ({
          id: k.id,
          name: k.name,
          keyPrefix: k.keyPrefix,
          scopes: k.scopes,
          revokedAt: k.revokedAt,
          createdAt: k.createdAt,
        }))}
        initialWebhooks={webhooks.map((w) => ({
          id: w.id,
          url: w.url,
          description: w.description,
          active: w.active,
          createdAt: w.createdAt,
        }))}
      />
    </div>
  );
}
