import { Badge, Card, Money, PageHeader } from "@sottolink/ui";
import { getContractId, getDb, getFxRate, getStore } from "@sottolink/db";
import { requireSession } from "@/lib/auth";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireSession();
  const db = await getDb();
  const store = await getStore(db, session.storeId, session.merchantId);
  const fx = getFxRate();

  const membersRes = await db.query(
    `select m.role, m.store_id, u.id as user_id, u.name, u.email,
            d.refund_limit_minor, d.expires_at_ms, d.revoked_at
       from memberships m
       join users u on u.id = m.user_id
       left join cashier_delegations d
         on d.cashier_user_id = u.id and d.store_id = $2
      where m.merchant_id = $1
      order by m.role asc, u.name asc`,
    [session.merchantId, session.storeId],
  );

  const assetLabel =
    store.asset.kind === "native"
      ? "XLM (native)"
      : `${store.asset.code} (${store.asset.issuer?.slice(0, 8)}...)`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Store settings"
        subtitle="Settlement configuration, disclosed FX quote fixture, and team roles."
      />

      <Card className="p-5">
        <h2 className="mb-3 text-base font-semibold">Store profile</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[12px] text-muted">Store name</dt>
            <dd className="font-medium">{store.name}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Local currency / TZ</dt>
            <dd className="font-medium">
              {store.displayCurrency} · {store.timezone}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">Settlement asset</dt>
            <dd className="font-mono text-[13px]">{assetLabel}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-muted">FX quote source (disclosed)</dt>
            <dd className="text-[13px]">{fx.source}</dd>
          </div>
        </dl>
      </Card>

      <SettingsClient
        initialSettlementAddress={store.settlementAddress}
        initialContractId={store.contractId ?? getContractId() ?? ""}
        isOwner={session.role === "owner"}
      />

      <Card className="overflow-hidden">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="text-base font-semibold">Team &amp; refund delegations</h2>
        </div>
        <ul className="divide-y divide-line">
          {(membersRes.rows as any[]).map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <div>
                <p className="font-medium">{m.name}</p>
                <p className="text-[12px] text-muted">{m.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={m.role === "owner" ? "accent" : "neutral"}>{m.role}</Badge>
                {m.refund_limit_minor && !m.revoked_at ? (
                  <Badge tone="success">
                    Refund cap: <Money amount={String(m.refund_limit_minor)} decimals={7} />
                  </Badge>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
