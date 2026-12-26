import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual, randomUUID } from "node:crypto";
import { getAppSecret } from "./config.js";
import type { Db } from "./client.js";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHex, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(derived, expected);
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
}

export async function findUserByEmail(db: Db, email: string): Promise<UserRow | null> {
  const res = await db.query<UserRow>("select id, email, name, password_hash from users where lower(email) = lower($1)", [email]);
  return res.rows[0] ?? null;
}

export interface SessionInfo {
  userId: string;
  email: string;
  name: string;
  merchantId: string;
  storeId: string;
  role: "owner" | "cashier" | "accountant";
  storeName: string;
}


function signServerlessSession(userId: string, expMs: number): string {
  const payload = Buffer.from(`${userId}:${expMs}`, "utf8").toString("base64url");
  const sig = createHmac("sha256", getAppSecret()).update(payload).digest("base64url");
  return `sls.${payload}.${sig}`;
}

function verifyServerlessSession(token: string): string | null {
  if (!token.startsWith("sls.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", getAppSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const decoded = Buffer.from(payload, "base64url").toString("utf8");
  const idx = decoded.lastIndexOf(":");
  if (idx <= 0) return null;
  const userId = decoded.slice(0, idx);
  const expMs = Number(decoded.slice(idx + 1));
  if (!Number.isFinite(expMs) || expMs <= Date.now()) return null;
  return userId;
}

export async function createSession(db: Db, userId: string, ttlMs = 1000 * 60 * 60 * 12): Promise<{ token: string; expiresAt: Date }> {
  const expiresAtMs = Date.now() + ttlMs;
  const token = !process.env.DATABASE_URL && process.env.VERCEL ? signServerlessSession(userId, expiresAtMs) : newSessionToken();
  const expiresAt = new Date(Date.now() + ttlMs);
  await db.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [hashToken(token), userId, expiresAt.toISOString()]);
  return { token, expiresAt };
}

export async function getSessionInfo(db: Db, token: string): Promise<SessionInfo | null> {
  if (!token || token.length < 20) return null;
  const res = await db.query<{
    user_id: string;
    email: string;
    name: string;
    merchant_id: string;
    store_id: string;
    role: SessionInfo["role"];
    store_name: string;
  }>(
    `select s.user_id, u.email, u.name, m.merchant_id, m.store_id, m.role, st.name as store_name
       from sessions s
       join users u on u.id = s.user_id
       join memberships m on m.user_id = u.id
       join stores st on st.id = m.store_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  let row = res.rows[0];
  if (!row && !process.env.DATABASE_URL && process.env.VERCEL) {
    const verifiedUserId = verifyServerlessSession(token);
    if (verifiedUserId) {
      const fallback = await db.query<{
        user_id: string;
        email: string;
        name: string;
        merchant_id: string;
        store_id: string;
        role: SessionInfo["role"];
        store_name: string;
      }>(
        `select u.id as user_id, u.email, u.name, m.merchant_id, m.store_id, m.role, st.name as store_name
           from users u
           join memberships m on m.user_id = u.id
           join stores st on st.id = m.store_id
          where u.id = $1 limit 1`,
        [verifiedUserId],
      );
      row = fallback.rows[0];
    }
  }
  if (!row) return null;
  return {
    userId: row.user_id,
    email: row.email,
    name: row.name,
    merchantId: row.merchant_id,
    storeId: row.store_id,
    role: row.role,
    storeName: row.store_name,
  };
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.query("delete from sessions where token_hash = $1", [hashToken(token)]);
}

export async function audit(
  db: Db,
  event: {
    merchantId?: string | null;
    storeId?: string | null;
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    outcome: "success" | "denied" | "failed";
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await db.query(
    `insert into audit_events (id, merchant_id, store_id, actor_user_id, action, entity_type, entity_id, outcome, metadata)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      newId("aud"),
      event.merchantId ?? null,
      event.storeId ?? null,
      event.actorUserId ?? null,
      event.action,
      event.entityType,
      event.entityId ?? null,
      event.outcome,
      JSON.stringify(event.metadata ?? {}),
    ],
  );
}
