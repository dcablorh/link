import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { assertCan, DomainError, newOpaqueId, type Actor, type Role } from "@sottolink/domain";
import { isAccountAddress, isContractAddress, isMuxedContractAddress } from "@sottolink/stellar";
import type { Db } from "./client.js";
import { bool, num } from "./client.js";
import { audit, hashToken, newId } from "./auth.js";
import { mapStore, type ProductRecord, type ReceiptRecord, type ShiftRecord, type StoreRow } from "./types.js";

// ---------------------------------------------------------------- products

export async function listProducts(db: Db, storeId: string, includeArchived = false): Promise<ProductRecord[]> {
  const res = await db.query(
    `select * from products where store_id = $1 ${includeArchived ? "" : "and active = true"} order by name asc`,
    [storeId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    storeId: row.store_id,
    name: row.name,
    sku: row.sku ?? null,
    priceMinor: num(row.price_minor),
    active: bool(row.active),
  }));
}

export async function createProduct(
  db: Db,
  actor: Actor,
  input: { storeId: string; name: string; priceMinor: bigint; sku?: string },
): Promise<ProductRecord> {
  assertCan(actor, "catalog:manage", input.storeId);
  if (input.priceMinor < 0n) throw new DomainError("INVALID_AMOUNT", "Price cannot be negative");
  const id = newOpaqueId("prd");
  const res = await db.query(
    "insert into products (id, store_id, name, sku, price_minor) values ($1,$2,$3,$4,$5) returning *",
    [id, input.storeId, input.name.trim(), input.sku ?? null, input.priceMinor.toString()],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: input.storeId,
    actorUserId: actor.userId,
    action: "product.create",
    entityType: "product",
    entityId: id,
    outcome: "success",
  });
  const row = res.rows[0] as any;
  return { id: row.id, storeId: row.store_id, name: row.name, sku: row.sku, priceMinor: num(row.price_minor), active: true };
}

export async function archiveProduct(db: Db, actor: Actor, productId: string): Promise<void> {
  assertCan(actor, "catalog:manage");
  const res = await db.query("update products set active=false, updated_at=now() where id=$1 and store_id=$2 returning id", [
    productId,
    actor.storeId,
  ]);
  if (!res.rows[0]) throw new DomainError("FORBIDDEN", "Product not found in this store");
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "product.archive",
    entityType: "product",
    entityId: productId,
    outcome: "success",
  });
}

// ---------------------------------------------------------------- shifts

export async function getOpenShift(db: Db, storeId: string, cashierUserId: string): Promise<ShiftRecord | null> {
  const res = await db.query(
    "select * from shifts where store_id=$1 and cashier_user_id=$2 and status='open' order by opened_at desc limit 1",
    [storeId, cashierUserId],
  );
  const row = res.rows[0];
  if (!row) return null;
  return mapShift(row);
}

function mapShift(row: any): ShiftRecord {
  return {
    id: row.id,
    storeId: row.store_id,
    cashierUserId: row.cashier_user_id,
    openingFloatMinor: num(row.opening_float_minor),
    closingCountedMinor: row.closing_counted_minor === null ? null : num(row.closing_counted_minor),
    status: row.status,
    openedAt: new Date(row.opened_at).toISOString(),
    closedAt: row.closed_at ? new Date(row.closed_at).toISOString() : null,
  };
}

export async function startShift(
  db: Db,
  actor: Actor,
  input: { storeId: string; openingFloatMinor: bigint },
): Promise<ShiftRecord> {
  assertCan(actor, "pos:operate", input.storeId);
  const existing = await getOpenShift(db, input.storeId, actor.userId);
  if (existing) return existing;
  const id = newOpaqueId("shf");
  const res = await db.query(
    "insert into shifts (id, store_id, cashier_user_id, opening_float_minor) values ($1,$2,$3,$4) returning *",
    [id, input.storeId, actor.userId, input.openingFloatMinor.toString()],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: input.storeId,
    actorUserId: actor.userId,
    action: "shift.start",
    entityType: "shift",
    entityId: id,
    outcome: "success",
  });
  return mapShift(res.rows[0] as any);
}

export async function endShift(
  db: Db,
  actor: Actor,
  shiftId: string,
  closingCountedMinor: bigint,
): Promise<{ shift: ShiftRecord; verifiedSalesMinor: bigint }> {
  assertCan(actor, "pos:operate");
  const res = await db.query(
    "select * from shifts where id=$1 and store_id=$2 and cashier_user_id=$3 and status='open'",
    [shiftId, actor.storeId, actor.userId],
  );
  const row = res.rows[0] as any;
  if (!row) throw new DomainError("VALIDATION_ERROR", "Open shift not found");
  const closed = await db.query(
    "update shifts set status='closed', closed_at=now(), closing_counted_minor=$1 where id=$2 returning *",
    [closingCountedMinor.toString(), shiftId],
  );
  const sales = await shiftVerifiedTotal(db, row.store_id, new Date(row.opened_at).getTime(), Date.now());
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: row.store_id,
    actorUserId: actor.userId,
    action: "shift.end",
    entityType: "shift",
    entityId: shiftId,
    outcome: "success",
    metadata: { verifiedSalesMinor: sales.toString() },
  });
  return { shift: mapShift(closed.rows[0] as any), verifiedSalesMinor: sales };
}

export async function shiftVerifiedTotal(db: Db, storeId: string, fromMs: number, toMs: number): Promise<bigint> {
  const res = await db.query(
    `select coalesce(sum(le.applied_minor), 0) as total
       from ledger_events le join invoices i on i.id = le.invoice_id
      where i.store_id = $1 and le.ledger_close_time_ms >= $2 and le.ledger_close_time_ms <= $3`,
    [storeId, fromMs, toMs],
  );
  return num((res.rows[0] as any)?.total ?? 0);
}

// ---------------------------------------------------------------- webhooks

export function signWebhookPayload(secret: string, timestamp: string, rawBody: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
}

export function verifyWebhookSignature(secret: string, timestamp: string, rawBody: string, signature: string): boolean {
  const expected = signWebhookPayload(secret, timestamp, rawBody);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createWebhookEndpoint(
  db: Db,
  actor: Actor,
  input: { storeId: string; url: string; description?: string },
): Promise<{ id: string; url: string; secret: string }> {
  assertCan(actor, "developer:manage", input.storeId);
  const secret = `whsec_${randomBytes(24).toString("base64url")}`;
  const id = newOpaqueId("whe");
  await db.query(
    "insert into webhook_endpoints (id, store_id, url, description, secret) values ($1,$2,$3,$4,$5)",
    [id, input.storeId, input.url, input.description ?? null, secret],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: input.storeId,
    actorUserId: actor.userId,
    action: "webhook.create",
    entityType: "webhook_endpoint",
    entityId: id,
    outcome: "success",
  });
  return { id, url: input.url, secret };
}

export async function listWebhookEndpoints(db: Db, actor: Actor) {
  assertCan(actor, "developer:manage");
  const res = await db.query(
    "select id, store_id, url, description, active, created_at from webhook_endpoints where store_id=$1 order by created_at desc",
    [actor.storeId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    storeId: row.store_id,
    url: row.url,
    description: row.description ?? null,
    active: bool(row.active),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

// ---------------------------------------------------------------- api keys

export const API_KEY_SCOPES = ["invoices:read", "invoices:write", "reports:read", "payments:read"] as const;

export async function createApiKey(
  db: Db,
  actor: Actor,
  input: { name: string; scopes: string[] },
): Promise<{ id: string; plaintextKey: string; scopes: string[] }> {
  assertCan(actor, "developer:manage");
  const allowed = new Set<string>(API_KEY_SCOPES);
  for (const scope of input.scopes) {
    if (!allowed.has(scope)) throw new DomainError("VALIDATION_ERROR", `Unknown scope ${scope}`);
  }
  if (input.scopes.length === 0) throw new DomainError("VALIDATION_ERROR", "At least one scope is required");
  const plaintextKey = `sk_test_${randomBytes(24).toString("base64url")}`;
  const id = newOpaqueId("key");
  await db.query(
    `insert into api_keys (id, merchant_id, store_id, name, key_prefix, key_hash, scopes)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id, actor.merchantId, actor.storeId, input.name.trim(), plaintextKey.slice(0, 12), hashToken(plaintextKey), input.scopes],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "api_key.create",
    entityType: "api_key",
    entityId: id,
    outcome: "success",
    metadata: { scopes: input.scopes },
  });
  return { id, plaintextKey, scopes: input.scopes };
}

export async function listApiKeys(db: Db, actor: Actor) {
  assertCan(actor, "developer:manage");
  const res = await db.query(
    "select id, name, key_prefix, scopes, revoked_at, last_used_at, created_at from api_keys where merchant_id=$1 order by created_at desc",
    [actor.merchantId],
  );
  return res.rows.map((row: any) => ({
    id: row.id,
    name: row.name,
    keyPrefix: row.key_prefix,
    scopes: row.scopes as string[],
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    lastUsedAt: row.last_used_at ? new Date(row.last_used_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function revokeApiKey(db: Db, actor: Actor, apiKeyId: string): Promise<void> {
  assertCan(actor, "developer:manage");
  await db.query(
    "update api_keys set revoked_at=now() where id=$1 and merchant_id=$2 and revoked_at is null",
    [apiKeyId, actor.merchantId],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "api_key.revoke",
    entityType: "api_key",
    entityId: apiKeyId,
    outcome: "success",
  });
}

export async function authenticateApiKey(
  db: Db,
  plaintextKey: string,
): Promise<{ actor: Actor; scopes: string[]; keyId: string } | null> {
  if (!plaintextKey.startsWith("sk_test_")) return null;
  const res = await db.query(
    `select k.id, k.merchant_id, k.store_id, k.scopes, m.user_id, m.role
       from api_keys k
       join memberships m on m.merchant_id = k.merchant_id
      where k.key_hash = $1 and k.revoked_at is null and (k.store_id is null or k.store_id = m.store_id)
      limit 1`,
    [hashToken(plaintextKey)],
  );
  const row = res.rows[0] as any;
  if (!row) return null;
  await db.query("update api_keys set last_used_at=now() where id=$1", [row.id]);
  return {
    actor: {
      userId: row.user_id,
      merchantId: row.merchant_id,
      storeId: row.store_id ?? null,
      role: row.role as Role,
    },
    scopes: row.scopes as string[],
    keyId: row.id,
  };
}

// ---------------------------------------------------------------- receipts

export async function getReceiptByPublicId(db: Db, publicId: string) {
  const res = await db.query(
    `select r.*, i.invoice_seq, i.public_token as invoice_token, i.store_id, i.status as invoice_status,
            i.local_currency, i.total_minor, s.name as store_name
       from receipts r
       join invoices i on i.id = r.invoice_id
       join stores s on s.id = i.store_id
      where r.public_token = $1`,
    [publicId],
  );
  const row = res.rows[0] as any;
  if (!row) return null;
  return {
    id: row.id,
    publicToken: row.public_token,
    invoiceId: row.invoice_id,
    invoiceSeq: String(row.invoice_seq),
    invoicePublicToken: row.invoice_token,
    storeName: row.store_name,
    amountMinor: num(row.amount_minor),
    assetLabel: row.asset_label,
    txHash: row.tx_hash,
    network: row.network,
    ledgerSequence: num(row.ledger_sequence),
    ledgerCloseTimeMs: num(row.ledger_close_time_ms),
    issuedAtMs: num(row.issued_at_ms),
    invoiceStatus: row.invoice_status,
  };
}

export async function listReceiptsForInvoice(db: Db, invoiceId: string): Promise<ReceiptRecord[]> {
  const res = await db.query("select * from receipts where invoice_id = $1 order by issued_at_ms desc", [invoiceId]);
  return res.rows.map((row: any) => ({
    id: row.id,
    publicToken: row.public_token,
    invoiceId: row.invoice_id,
    ledgerEventId: row.ledger_event_id,
    amountMinor: num(row.amount_minor),
    assetLabel: row.asset_label,
    txHash: row.tx_hash,
    network: row.network,
    ledgerSequence: num(row.ledger_sequence),
    ledgerCloseTimeMs: num(row.ledger_close_time_ms),
    issuedAtMs: num(row.issued_at_ms),
  }));
}

// ---------------------------------------------------------------- reports

export interface DailyReportRow {
  date: string;
  settledAssetMinor: bigint;
  refundsAssetMinor: bigint;
  netAssetMinor: bigint;
  paymentsCount: number;
  localInvoicedMinor: bigint;
  localEstimateNote: string;
}

export async function dailyReport(
  db: Db,
  actor: Actor,
  options: { fromMs: number; toMs: number },
): Promise<{
  storeName: string;
  assetCode: string;
  localCurrency: string;
  timezone: string;
  rows: DailyReportRow[];
  totals: { settledAssetMinor: bigint; refundsAssetMinor: bigint; netAssetMinor: bigint; paymentsCount: number };
}> {
  assertCan(actor, "report:read");
  if (!actor.storeId) throw new DomainError("VALIDATION_ERROR", "A store is required for reports");
  const store = mapStore(
    (
      await db.query("select * from stores where id=$1 and merchant_id=$2", [actor.storeId, actor.merchantId])
    ).rows[0] as any,
  );
  const ledgerRes = await db.query(
    `select le.applied_minor, le.ledger_close_time_ms, le.invoice_id
       from ledger_events le join invoices i on i.id = le.invoice_id
      where i.store_id = $1 and le.applied_minor > 0
        and le.ledger_close_time_ms >= $2 and le.ledger_close_time_ms < $3`,
    [actor.storeId, options.fromMs, options.toMs],
  );
  const refundRes = await db.query(
    `select amount_minor, updated_at from refunds
      where store_id=$1 and status='confirmed' and updated_at >= to_timestamp($2 / 1000.0) and updated_at < to_timestamp($3 / 1000.0)`,
    [actor.storeId, options.fromMs, options.toMs],
  );
  const invoiceRes = await db.query(
    `select total_minor, local_currency from invoices
      where store_id=$1 and created_at >= to_timestamp($2 / 1000.0) and created_at < to_timestamp($3 / 1000.0)`,
    [actor.storeId, options.fromMs, options.toMs],
  );

  const dayKey = (ms: number): string => {
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: store.timezone, year: "numeric", month: "2-digit", day: "2-digit" });
    return fmt.format(new Date(ms));
  };
  const buckets = new Map<string, DailyReportRow>();
  const ensure = (date: string): DailyReportRow => {
    let row = buckets.get(date);
    if (!row) {
      row = {
        date,
        settledAssetMinor: 0n,
        refundsAssetMinor: 0n,
        netAssetMinor: 0n,
        paymentsCount: 0,
        localInvoicedMinor: 0n,
        localEstimateNote: "Local amounts are invoice estimates, not settled asset totals.",
      };
      buckets.set(date, row);
    }
    return row;
  };
  for (const row of ledgerRes.rows as any[]) {
    const bucket = ensure(dayKey(Number(row.ledger_close_time_ms)));
    bucket.settledAssetMinor += num(row.applied_minor);
    bucket.paymentsCount += 1;
  }
  for (const row of refundRes.rows as any[]) {
    const bucket = ensure(dayKey(new Date(row.updated_at).getTime()));
    bucket.refundsAssetMinor += num(row.amount_minor);
  }
  for (const row of invoiceRes.rows as any[]) {
    const bucket = ensure(dayKey(Date.now()));
    bucket.localInvoicedMinor += num(row.total_minor);
  }
  const rows = Array.from(buckets.values())
    .map((r) => ({ ...r, netAssetMinor: r.settledAssetMinor - r.refundsAssetMinor }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const totals = rows.reduce(
    (acc, r) => {
      acc.settledAssetMinor += r.settledAssetMinor;
      acc.refundsAssetMinor += r.refundsAssetMinor;
      acc.netAssetMinor += r.netAssetMinor;
      acc.paymentsCount += r.paymentsCount;
      return acc;
    },
    { settledAssetMinor: 0n, refundsAssetMinor: 0n, netAssetMinor: 0n, paymentsCount: 0 },
  );
  return {
    storeName: store.name,
    assetCode: store.asset.kind === "native" ? "XLM" : store.asset.code ?? "USDC",
    localCurrency: store.displayCurrency,
    timezone: store.timezone,
    rows,
    totals,
  };
}

// ---------------------------------------------------------------- stores

export async function updateStoreSettlement(
  db: Db,
  actor: Actor,
  input: { storeId: string; settlementAddress: string; contractId?: string | null },
): Promise<StoreRow> {
  assertCan(actor, "wallet:change", input.storeId);
  if (actor.role !== "owner") throw new DomainError("FORBIDDEN", "Only the owner can change settlement settings");
  const addr = input.settlementAddress.trim();
  if (!isContractAddress(addr) && !isAccountAddress(addr) && !isMuxedContractAddress(addr)) {
    throw new DomainError("VALIDATION_ERROR", "Settlement address must be a valid Stellar address");
  }
  if (input.contractId && !isContractAddress(input.contractId)) {
    throw new DomainError("VALIDATION_ERROR", "Routing contract must be a valid C... contract address");
  }
  const res = await db.query(
    `update stores set settlement_address=$1, contract_id=coalesce($2, contract_id), updated_at=now()
      where id=$3 and merchant_id=$4 returning *`,
    [addr, input.contractId ?? null, input.storeId, actor.merchantId],
  );
  if (!res.rows[0]) throw new DomainError("VALIDATION_ERROR", "Store not found");
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: input.storeId,
    actorUserId: actor.userId,
    action: "store.settlement.update",
    entityType: "store",
    entityId: input.storeId,
    outcome: "success",
  });
  return mapStore(res.rows[0] as any);
}

export async function getStoreMembers(db: Db, merchantId: string) {
  const res = await db.query(
    `select u.id as user_id, u.email, u.name, m.role, m.store_id
       from memberships m join users u on u.id = m.user_id where m.merchant_id = $1 order by m.role`,
    [merchantId],
  );
  return res.rows.map((row: any) => ({
    userId: row.user_id,
    email: row.email,
    name: row.name,
    role: row.role,
    storeId: row.store_id,
  }));
}

export async function setCashierDelegation(
  db: Db,
  actor: Actor,
  input: { cashierUserId: string; refundLimitMinor: bigint; expiresAtMs: number | null },
): Promise<void> {
  assertCan(actor, "store:manage");
  if (actor.role !== "owner") throw new DomainError("FORBIDDEN", "Only the owner can delegate refund limits");
  if (!actor.storeId) throw new DomainError("VALIDATION_ERROR", "Store scope required");
  await db.query(
    `insert into cashier_delegations (id, merchant_id, store_id, cashier_user_id, refund_limit_minor, expires_at_ms)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (store_id, cashier_user_id)
     do update set refund_limit_minor=excluded.refund_limit_minor, expires_at_ms=excluded.expires_at_ms,
       revoked_at_ms=null`,
    [
      newId("del"),
      actor.merchantId,
      actor.storeId,
      input.cashierUserId,
      input.refundLimitMinor.toString(),
      input.expiresAtMs,
    ],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "delegation.set",
    entityType: "cashier_delegation",
    entityId: input.cashierUserId,
    outcome: "success",
    metadata: { refundLimitMinor: input.refundLimitMinor.toString(), expiresAtMs: input.expiresAtMs },
  });
}

export async function getCashierDelegation(db: Db, storeId: string, cashierUserId: string) {
  const res = await db.query(
    "select * from cashier_delegations where store_id=$1 and cashier_user_id=$2",
    [storeId, cashierUserId],
  );
  const row = res.rows[0] as any;
  if (!row) return null;
  return {
    storeId: row.store_id as string,
    cashierUserId: row.cashier_user_id as string,
    refundLimitMinor: num(row.refund_limit_minor),
    expiresAtMs: row.expires_at_ms === null ? null : Number(row.expires_at_ms),
    revokedAtMs: row.revoked_at_ms === null ? null : Number(row.revoked_at_ms),
  };
}

// ---------------------------------------------------------------- indexer state

export async function getIndexerState(db: Db, id = "sac_transfer"): Promise<{ cursor: string | null; lastLedger: bigint | null }> {
  const res = await db.query("select cursor, last_ledger from indexer_state where id=$1", [id]);
  const row = res.rows[0] as any;
  return { cursor: row?.cursor ?? null, lastLedger: row?.last_ledger === null || row?.last_ledger === undefined ? null : num(row.last_ledger) };
}

export async function saveIndexerState(db: Db, state: { cursor: string | null; lastLedger: bigint | null }, id = "sac_transfer"): Promise<void> {
  await db.query(
    `insert into indexer_state (id, cursor, last_ledger, updated_at) values ($1,$2,$3,now())
     on conflict (id) do update set cursor=excluded.cursor, last_ledger=excluded.last_ledger, updated_at=now()`,
    [id, state.cursor, state.lastLedger === null ? null : state.lastLedger.toString()],
  );
}

export async function expireOverdueInvoices(db: Db, nowMs: number): Promise<number> {
  const res = await db.query(
    `update invoices set status='expired', updated_at=now(), version=version+1
      where status='open' and due_at_ms is not null and due_at_ms < $1 and received_minor = 0`,
    [nowMs],
  );
  return res.rows.length;
}
