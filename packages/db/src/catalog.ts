import { assertCan, DomainError, type Actor } from "@sottolink/domain";
import type { Db } from "./client.js";
import { bool, json, num } from "./client.js";
import { audit, hashToken, newId } from "./auth.js";
import { mapRefund, type ProductRecord, type ShiftRecord } from "./types.js";

export function mapProduct(row: Record<string, any>): ProductRecord {
  return {
    id: row.id,
    storeId: row.store_id,
    name: row.name,
    sku: row.sku ?? null,
    priceMinor: num(row.price_minor),
    active: bool(row.active),
  };
}

export async function listProducts(db: Db, actor: Actor, includeArchived = false): Promise<ProductRecord[]> {
  const storeId = actor.storeId;
  if (!storeId) return [];
  const res = await db.query(
    `select * from products where store_id = $1 ${includeArchived ? "" : "and active = true"} order by name asc`,
    [storeId],
  );
  return res.rows.map(mapProduct);
}

export async function createProduct(
  db: Db,
  actor: Actor,
  input: { name: string; priceMinor: bigint; sku?: string | null },
): Promise<ProductRecord> {
  assertCan(actor, "catalog:manage", actor.storeId);
  if (!actor.storeId) throw new DomainError("FORBIDDEN", "No store selected");
  if (input.priceMinor < 0n) throw new DomainError("INVALID_AMOUNT", "Price cannot be negative");
  const id = newId("prd");
  await db.query(
    "insert into products (id, store_id, name, sku, price_minor) values ($1,$2,$3,$4,$5)",
    [id, actor.storeId, input.name.trim(), input.sku ?? null, input.priceMinor.toString()],
  );
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "product.create",
    entityType: "product",
    entityId: id,
    outcome: "success",
  });
  const res = await db.query("select * from products where id = $1", [id]);
  return mapProduct(res.rows[0] as any);
}

export async function archiveProduct(db: Db, actor: Actor, productId: string): Promise<ProductRecord> {
  assertCan(actor, "catalog:manage", actor.storeId);
  const res = await db.query(
    "update products set active = false, updated_at = now() where id = $1 and store_id = $2 returning *",
    [productId, actor.storeId],
  );
  const row = res.rows[0];
  if (!row) throw new DomainError("VALIDATION_ERROR", "Product not found");
  await audit(db, {
    merchantId: actor.merchantId,
    storeId: actor.storeId,
    actorUserId: actor.userId,
    action: "product.archive",
    entityType: "product",
    entityId: productId,
    outcome: "success",
  });
  return mapProduct(row as any);
}

export function mapShift(row: Record<string, any>): ShiftRecord {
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

export async function getOpenShift(db: Db, actor: Actor): Promise<ShiftRecord | null> {
  assertCan(actor, "pos:operate", actor.storeId);
  const res = await db.query(
    "select * from shifts where store_id = $1 and cashier_user_id = $2 and status = 'open' order by opened_at desc limit 1",
    [actor.storeId, actor.userId],
  );
  return res.rows[0] ? mapShift(res.rows[0] as any) : null;
}

export async function startShift(db: Db, actor: Actor, openingFloatMinor = 0n): Promise<ShiftRecord> {
  assertCan(actor, "pos:operate", actor.storeId);
  if (!actor.storeId) throw new DomainError("FORBIDDEN", "No store selected");
  return db.transaction(async (tx) => {
    const existing = await tx.query(
      "select id from shifts where store_id=$1 and cashier_user_id=$2 and status='open'",
      [actor.storeId, actor.userId],
    );
    if (existing.rows[0]) throw new DomainError("INVALID_TRANSITION", "A shift is already open for this cashier");
    const id = newId("shf");
    await tx.query(
      "insert into shifts (id, store_id, cashier_user_id, opening_float_minor) values ($1,$2,$3,$4)",
      [id, actor.storeId, actor.userId, openingFloatMinor.toString()],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "shift.start",
      entityType: "shift",
      entityId: id,
      outcome: "success",
    });
    const res = await tx.query("select * from shifts where id = $1", [id]);
    return mapShift(res.rows[0] as any);
  });
}

export async function endShift(db: Db, actor: Actor, shiftId: string, closingCountedMinor: bigint): Promise<ShiftRecord> {
  assertCan(actor, "pos:operate", actor.storeId);
  return db.transaction(async (tx) => {
    const res = await tx.query(
      `update shifts set status='closed', closed_at=now(), closing_counted_minor=$1
        where id=$2 and store_id=$3 and cashier_user_id=$4 and status='open' returning *`,
      [closingCountedMinor.toString(), shiftId, actor.storeId, actor.userId],
    );
    const row = res.rows[0];
    if (!row) throw new DomainError("INVALID_TRANSITION", "Open shift not found for this cashier");
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "shift.end",
      entityType: "shift",
      entityId: shiftId,
      outcome: "success",
    });
    return mapShift(row as any);
  });
}

/** Verified payment totals for a shift window, from finalized ledger events only. */
export async function shiftTotals(
  db: Db,
  shift: ShiftRecord,
): Promise<{ confirmedMinor: bigint; paymentsCount: number }> {
  const res = await db.query(
    `select coalesce(sum(le.applied_minor), 0) as total, count(*) as cnt
       from ledger_events le
       join invoices i on i.id = le.invoice_id
      where i.store_id = $1 and le.applied_minor > 0
        and le.ledger_close_time_ms >= $2
        and ($3::bigint is null or le.ledger_close_time_ms <= $3)`,
    [
      shift.storeId,
      String(Date.parse(shift.openedAt)),
      shift.closedAt ? String(Date.parse(shift.closedAt)) : null,
    ],
  );
  const row = res.rows[0] as any;
  return { confirmedMinor: num(row.total), paymentsCount: Number(row.cnt) };
}

export async function listShifts(db: Db, actor: Actor): Promise<ShiftRecord[]> {
  if (!actor.storeId) return [];
  const allowed = actor.role === "owner" || actor.role === "accountant" || actor.role === "cashier";
  if (!allowed) return [];
  const res = await db.query(
    actor.role === "cashier"
      ? "select * from shifts where store_id=$1 and cashier_user_id=$2 order by opened_at desc limit 50"
      : "select * from shifts where store_id=$1 order by opened_at desc limit 50",
    actor.role === "cashier" ? [actor.storeId, actor.userId] : [actor.storeId],
  );
  return res.rows.map((r: any) => mapShift(r));
}
