import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { assertCan, DomainError, type Actor, type Capability } from "@sottolink/domain";
import type { Db } from "./client.js";
import { audit, hashToken, newId } from "./auth.js";

export const API_KEY_SCOPES: Capability[] = [
  "invoice:read",
  "invoice:create",
  "payment:read",
  "report:read",
];

export interface WebhookEndpointRecord {
  id: string;
  storeId: string;
  url: string;
  description: string | null;
  active: boolean;
  secretPreview: string;
  createdAt: string;
}

export async function createWebhookEndpoint(
  db: Db,
  actor: Actor,
  input: { url: string; description?: string },
): Promise<WebhookEndpointRecord & { secret: string }> {
  assertCan(actor, "developer:manage", actor.storeId);
  if (!actor.storeId) throw new DomainError("FORBIDDEN", "No store selected");
  if (!/^https:\/\//.test(input.url) && !/^http:\/\/localhost(:\d+)?\//.test(input.url)) {
    throw new DomainError("VALIDATION_ERROR", "Webhook URLs must use https (localhost http is allowed for development)");
  }
  const id = newId("whe");
  const secret = "whsec_" + randomBytes(24).toString("base64url");
  await db.query(
    "insert into webhook_endpoints (id, store_id, url, description, secret) values ($1,$2,$3,$4,$5)",
    [id, actor.storeId, input.url, input.description ?? null, secret],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "webhook.create",
    entityType: "webhook_endpoint",
    entityId: id,
    outcome: "success",
  });
  return {
    id,
    storeId: actor.storeId,
    url: input.url,
    description: input.description ?? null,
    active: true,
    secretPreview: secret.slice(0, 10) + "…",
    createdAt: new Date().toISOString(),
    secret,
  };
}

export async function listWebhookEndpoints(db: Db, actor: Actor): Promise<WebhookEndpointRecord[]> {
  assertCan(actor, "developer:manage", actor.storeId);
  const res = await db.query(
    "select * from webhook_endpoints where store_id = $1 order by created_at desc",
    [actor.storeId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    storeId: row.store_id,
    url: row.url,
    description: row.description ?? null,
    active: row.active,
    secretPreview: String(row.secret).slice(0, 10) + "…",
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export function signWebhookBody(secret: string, timestampSeconds: number, rawBody: string): string {
  const signedPayload = `${timestampSeconds}.${rawBody}`;
  const signature = createHmac("sha256", secret).update(signedPayload).digest("hex");
  return `t=${timestampSeconds},v1=${signature}`;
}

/** Constant-time verification helper (also used by tests and the delivery worker). */
export function verifyWebhookSignature(
  secret: string,
  header: string,
  rawBody: string,
  nowMs: number,
  toleranceSeconds = 300,
): boolean {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  if (!parts.t || !parts.v1) return false;
  const ts = Number(parts.t);
  if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > toleranceSeconds) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(parts.v1, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  revokedAt: string | null;
  createdAt: string;
}

export async function createApiKey(
  db: Db,
  actor: Actor,
  input: { name: string; scopes: string[] },
): Promise<ApiKeyRecord & { key: string }> {
  assertCan(actor, "developer:manage", actor.storeId);
  const scopes = input.scopes.filter((s) => (API_KEY_SCOPES as string[]).includes(s));
  if (scopes.length === 0) throw new DomainError("VALIDATION_ERROR", "Choose at least one valid API scope");
  const raw = "sk_test_" + randomBytes(24).toString("base64url");
  const id = newId("key");
  const prefix = raw.slice(0, 14);
  await db.query(
    `insert into api_keys (id, merchant_id, store_id, name, key_prefix, key_hash, scopes)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, actor.merchantId, actor.storeId, input.name.trim() || "Default key", prefix, hashToken(raw), scopes],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "api_key.create",
    entityType: "api_key",
    entityId: id,
    outcome: "success",
    metadata: { scopes },
  });
  return {
    id,
    name: input.name,
    keyPrefix: prefix,
    scopes,
    revokedAt: null,
    createdAt: new Date().toISOString(),
    key: raw,
  };
}

export async function listApiKeys(db: Db, actor: Actor): Promise<ApiKeyRecord[]> {
  assertCan(actor, "developer:manage", actor.storeId);
  const res = await db.query(
    "select * from api_keys where merchant_id=$1 and store_id=$2 order by created_at desc",
    [actor.merchantId, actor.storeId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    name: row.name,
    keyPrefix: row.key_prefix,
    scopes: row.scopes,
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function revokeApiKey(db: Db, actor: Actor, keyId: string): Promise<void> {
  assertCan(actor, "developer:manage", actor.storeId);
  await db.query(
    "update api_keys set revoked_at = now() where id=$1 and merchant_id=$2 and store_id=$3 and revoked_at is null",
    [keyId, actor.merchantId, actor.storeId],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "api_key.revoke",
    entityType: "api_key",
    entityId: keyId,
    outcome: "success",
  });
}

export interface ApiKeyActor extends Actor {
  scopes: Capability[];
  keyId: string;
}

export async function authenticateApiKey(db: Db, rawKey: string): Promise<ApiKeyActor | null> {
  if (!rawKey.startsWith("sk_test_")) return null;
  const res = await db.query(
    "select * from api_keys where key_hash=$1 and revoked_at is null",
    [hashToken(rawKey)],
  );
  const row = res.rows[0] as any;
  if (!row) return null;
  await db.query("update api_keys set last_used_at = now() where id=$1", [row.id]);
  return {
    userId: row.id,
    keyId: row.id,
    merchantId: row.merchant_id,
    storeId: row.store_id,
    role: "owner",
    scopes: row.scopes as Capability[],
  };
}

export async function seenEvents(db: Db, eventId: string): Promise<boolean> {
  const res = await db.query("select 1 from idempotency_keys where idem_key = $1 limit 1", [eventId]);
  return res.rows.length > 0;
}

export async function outboxPending(db: Db, limit = 20) {
  const res = await db.query(
    "select * from outbox where status='pending' order by created_at asc limit $1",
    [limit],
  );
  return res.rows;
}

export async function webhookDeliveriesPending(db: Db, limit = 20) {
  const res = await db.query(
    `select d.*, e.url, e.secret from webhook_deliveries d join webhook_endpoints e on e.id = d.endpoint_id
      where d.status='pending' order by d.created_at asc limit $1`,
    [limit],
  );
  return res.rows;
}
