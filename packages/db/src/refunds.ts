import {
  assertCan,
  assetKey,
  assertRefundAllowed,
  canApproveRefund,
  canCashierRefund,
  DomainError,
  newOpaqueId,
  type Actor,
} from "@sottolink/domain";
import type { Db } from "./client.js";
import { audit, newId } from "./auth.js";
import { mapRefund, type RefundRecord } from "./types.js";

export interface RequestRefundInput {
  invoiceId: string;
  ledgerEventId: string;
  amountMinor: bigint;
  destination: string;
  assetCode: string;
  assetIssuer?: string | null;
  reason: string;
}

export async function requestRefund(db: Db, actor: Actor, input: RequestRefundInput): Promise<RefundRecord> {
  if (input.amountMinor <= 0n) throw new DomainError("INVALID_AMOUNT", "Refund amount must be positive");
  if (!input.reason.trim() || input.reason.trim().length < 3) {
    throw new DomainError("VALIDATION_ERROR", "A refund reason is required");
  }
  return db.transaction(async (tx) => {
    const invRes = await tx.query(
      `select i.*, s.merchant_id, s.settlement_address from invoices i join stores s on s.id = i.store_id
        where i.id = $1 for update of i`,
      [input.invoiceId],
    );
    const invoice = invRes.rows[0] as any;
    if (!invoice || invoice.merchant_id !== actor.merchantId || (actor.storeId && invoice.store_id !== actor.storeId)) {
      throw new DomainError("FORBIDDEN", "Invoice not found in this store");
    }

    if (actor.role === "cashier") {
      const delRes = await tx.query(
        `select * from cashier_delegations where store_id = $1 and cashier_user_id = $2`,
        [invoice.store_id, actor.userId],
      );
      const del = delRes.rows[0] as any;
      const delegation = del
        ? {
            storeId: del.store_id as string,
            cashierUserId: del.cashier_user_id as string,
            refundLimitMinor: del.refund_limit_minor === null ? null : BigInt(del.refund_limit_minor),
            expiresAtMs: del.expires_at_ms === null ? null : Number(del.expires_at_ms),
            revokedAtMs: del.revoked_at_ms === null ? null : Number(del.revoked_at_ms),
          }
        : null;
      const allowed = canCashierRefund(delegation, invoice.store_id, Date.now(), input.amountMinor);
      if (!allowed.allowed) throw new DomainError("FORBIDDEN", allowed.reason ?? "Refund not permitted");
    } else if (actor.role !== "owner") {
      throw new DomainError("FORBIDDEN", "Only the owner or a delegated cashier can request refunds");
    }

    // Refunds may only be issued against a verified receipt for this invoice.
    const paymentRes = await tx.query(
      `select * from ledger_events where id = $1 and invoice_id = $2 and applied_minor > 0
         and outcome in ('allocated', 'exception')`,
      [input.ledgerEventId, input.invoiceId],
    );
    if (!paymentRes.rows[0]) {
      throw new DomainError("VALIDATION_ERROR", "Refund must reference a verified payment for this invoice");
    }
    const expectedIssuer = invoice.asset_kind === "native" ? null : invoice.asset_issuer ?? null;
    const expectedAsset = invoice.asset_kind === "native" ? { kind: "native" as const } :
      invoice.asset_kind === "contract" ? { kind: "contract" as const, contractId: expectedIssuer ?? undefined } :
      { kind: "credit" as const, code: invoice.asset_code, issuer: expectedIssuer ?? undefined };
    if (input.assetCode !== invoice.asset_code || (input.assetIssuer ?? null) !== expectedIssuer ||
      (paymentRes.rows[0] as { asset_key: string }).asset_key !== assetKey(expectedAsset)) {
      throw new DomainError("VALIDATION_ERROR", "Refund asset must match the original verified invoice asset and issuer");
    }

    const sums = await tx.query(
      `select
         coalesce(sum(case when status = 'confirmed' then amount_minor else 0 end), 0) as confirmed,
         coalesce(sum(case when status in ('pending_approval', 'approved', 'submitted') then amount_minor else 0 end), 0) as pending
       from refunds where invoice_id = $1`,
      [input.invoiceId],
    );
    const confirmed = BigInt((sums.rows[0] as any).confirmed ?? 0);
    const pending = BigInt((sums.rows[0] as any).pending ?? 0);
    assertRefundAllowed({
      receivedMinor: BigInt(invoice.received_minor),
      refundedConfirmedMinor: confirmed,
      refundedPendingMinor: pending,
      requestedMinor: input.amountMinor,
    });

    const id = newOpaqueId("rfd");
    await tx.query(
      `insert into refunds (id, merchant_id, store_id, invoice_id, ledger_event_id, amount_minor, destination,
         asset_code, asset_issuer, reason, status, requested_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending_approval',$11)`,
      [
        id,
        actor.merchantId,
        invoice.store_id,
        input.invoiceId,
        input.ledgerEventId,
        input.amountMinor.toString(),
        input.destination,
        input.assetCode,
        input.assetIssuer ?? null,
        input.reason.trim(),
        actor.userId,
      ],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: invoice.store_id,
      actorUserId: actor.userId,
      action: "refund.request",
      entityType: "refund",
      entityId: id,
      outcome: "success",
      metadata: { amountMinor: input.amountMinor.toString(), invoiceId: input.invoiceId },
    });
    const res = await tx.query("select * from refunds where id = $1", [id]);
    return mapRefund(res.rows[0] as any);
  });
}

export async function approveRefund(db: Db, actor: Actor, refundId: string): Promise<RefundRecord> {
  if (!canApproveRefund(actor, actor.storeId ?? "")) {
    throw new DomainError("FORBIDDEN", "Only the store owner can approve refunds");
  }
  return db.transaction(async (tx) => {
    const invRes = await tx.query(
      "select * from invoices where id = (select invoice_id from refunds where id = $1) for update",
      [refundId],
    );
    if (!invRes.rows[0]) throw new DomainError("VALIDATION_ERROR", "Refund not found");
    const res = await tx.query(
      "select * from refunds where id = $1 and merchant_id = $2 and store_id = $3 for update",
      [refundId, actor.merchantId, actor.storeId],
    );
    const row = res.rows[0] as any;
    if (!row) throw new DomainError("FORBIDDEN", "Refund not found in this store");
    if (row.status !== "pending_approval") {
      throw new DomainError("INVALID_TRANSITION", `Refund is already ${row.status}`);
    }
    if (actor.userId === row.requested_by) {
      // Owner self-approval is allowed for a single-owner store; the audit trail records both actions.
    }
    await tx.query(
      "update refunds set status = 'approved', approved_by = $1, approved_at = now(), updated_at = now() where id = $2",
      [actor.userId, refundId],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "refund.approve",
      entityType: "refund",
      entityId: refundId,
      outcome: "success",
      metadata: { amountMinor: String(row.amount_minor) },
    });
    const updated = await tx.query("select * from refunds where id = $1", [refundId]);
    return mapRefund(updated.rows[0] as any);
  });
}

export async function rejectRefund(db: Db, actor: Actor, refundId: string, note: string): Promise<RefundRecord> {
  if (actor.role !== "owner") throw new DomainError("FORBIDDEN", "Only the store owner can reject refunds");
  return db.transaction(async (tx) => {
    const res = await tx.query("select * from refunds where id = $1 for update", [refundId]);
    const row = res.rows[0] as any;
    if (!row || row.merchant_id !== actor.merchantId || (actor.storeId && row.store_id !== actor.storeId)) {
      throw new DomainError("FORBIDDEN", "Refund not found in this store");
    }
    if (row.status !== "pending_approval" && row.status !== "approved") {
      throw new DomainError("INVALID_TRANSITION", `Refund is already ${row.status}`);
    }
    await tx.query(
      "update refunds set status='rejected', updated_at=now() where id=$1",
      [refundId],
    );
    await audit(tx, {
      merchantId: actor.merchantId,
      storeId: actor.storeId,
      actorUserId: actor.userId,
      action: "refund.reject",
      entityType: "refund",
      entityId: refundId,
      outcome: "success",
      metadata: { note },
    });
    const updated = await tx.query("select * from refunds where id = $1", [refundId]);
    return mapRefund(updated.rows[0] as any);
  });
}

export async function markRefundSubmitted(db: Db, refundId: string, txHash: string): Promise<RefundRecord> {
  const res = await db.query(
    `update refunds set status='submitted', tx_hash=$1, updated_at=now()
      where id=$2 and status='approved' returning *`,
    [txHash, refundId],
  );
  const row = res.rows[0];
  if (!row) throw new DomainError("INVALID_TRANSITION", "Refund must be approved before submission");
  return mapRefund(row as any);
}

export async function markRefundFailed(db: Db, refundId: string, note: string): Promise<RefundRecord> {
  const res = await db.query(
    `update refunds set status='failed', updated_at=now() where id=$1 and status in ('approved','submitted') returning *`,
    [refundId],
  );
  const row = res.rows[0];
  if (!row) throw new DomainError("INVALID_TRANSITION", "Refund cannot be marked failed");
  const auditRow = row as Record<string, unknown>;
  await audit(db, {
    merchantId: String(auditRow.merchant_id),
    storeId: String(auditRow.store_id),
    action: "refund.failed",
    entityType: "refund",
    entityId: refundId,
    outcome: "failed",
    metadata: { note },
  });
  return mapRefund(row as any);
}

export async function confirmRefundByTxHash(db: Db, txHash: string): Promise<RefundRecord | null> {
  return db.transaction(async (tx) => {
    const res = await tx.query(
      "update refunds set status='confirmed', updated_at=now() where tx_hash=$1 and status='submitted' returning *",
      [txHash],
    );
    const row = res.rows[0] as any;
    if (!row) return null;
    await audit(tx, {
      merchantId: row.merchant_id,
      storeId: row.store_id,
      action: "refund.confirmed",
      entityType: "refund",
      entityId: row.id,
      outcome: "success",
      metadata: { txHash },
    });
    return mapRefund(row);
  });
}

export async function listRefunds(db: Db, actor: Actor): Promise<RefundRecord[]> {
  assertCan(actor, "refund:read");
  const params: unknown[] = [actor.merchantId];
  let where = "r.merchant_id = $1";
  if (actor.storeId) {
    params.push(actor.storeId);
    where += ` and r.store_id = $${params.length}`;
  }
  const res = await db.query(
    `select r.* from refunds r where ${where} order by r.created_at desc limit 100`,
    params,
  );
  return res.rows.map(mapRefund);
}

export async function getRefundById(db: Db, actor: Actor, refundId: string): Promise<RefundRecord> {
  const res = await db.query(
    "select * from refunds where id = $1 and merchant_id = $2",
    [refundId, actor.merchantId],
  );
  const row = res.rows[0];
  if (!row || (actor.storeId && row.store_id !== actor.storeId)) {
    throw new DomainError("FORBIDDEN", "Refund not found in this store");
  }
  return mapRefund(row);
}
