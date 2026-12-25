export const ROLES = ["owner", "cashier", "accountant"] as const;
export type Role = (typeof ROLES)[number];

export const CAPABILITIES = [
  "store:manage",
  "wallet:change",
  "member:invite",
  "invoice:create",
  "invoice:read",
  "payment:read",
  "exception:read",
  "exception:resolve",
  "refund:create",
  "refund:approve",
  "refund:read",
  "pos:operate",
  "catalog:manage",
  "report:read",
  "developer:manage",
  "treasury:read",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  owner: CAPABILITIES,
  cashier: [
    "invoice:create",
    "invoice:read",
    "payment:read",
    "pos:operate",
    "catalog:manage",
    "exception:read",
  ],
  accountant: [
    "invoice:read",
    "payment:read",
    "exception:read",
    "exception:resolve",
    "refund:read",
    "report:read",
    "treasury:read",
  ],
};

export interface Actor {
  userId: string;
  merchantId: string;
  storeId: string | null;
  role: Role;
}

export function can(actor: Actor, capability: Capability): boolean {
  return ROLE_CAPABILITIES[actor.role].includes(capability);
}

/** Deny by default. The store scope must match when a capability is store-scoped. */
export function assertCan(actor: Actor, capability: Capability, storeId?: string | null): void {
  if (!can(actor, capability)) {
    throw new ForbiddenError(`Role ${actor.role} is not permitted to ${capability}`);
  }
  if (storeId && actor.storeId && actor.storeId !== storeId) {
    throw new ForbiddenError("Actor is not a member of this store");
  }
}

import { DomainError } from "./errors.js";

export class ForbiddenError extends DomainError {
  constructor(message: string) {
    super("FORBIDDEN", message);
    this.name = "ForbiddenError";
  }
}

/**
 * Delegated cashier authority (CAP-71 style delegation):
 * an owner can grant a cashier a refund cap and an expiry. Scope, cap and expiry
 * are all enforced; a revoked or expired delegation fails closed.
 */
export interface CashierDelegation {
  storeId: string;
  cashierUserId: string;
  refundLimitMinor: bigint | null;
  expiresAtMs: number | null;
  revokedAtMs: number | null;
}

export function canCashierRefund(
  delegation: CashierDelegation | null,
  storeId: string,
  nowMs: number,
  amountMinor: bigint,
): { allowed: boolean; reason?: string } {
  if (!delegation) return { allowed: false, reason: "No refund delegation exists for this cashier" };
  if (delegation.storeId !== storeId) return { allowed: false, reason: "Delegation is for a different store" };
  if (delegation.revokedAtMs !== null) return { allowed: false, reason: "Delegation has been revoked" };
  if (delegation.expiresAtMs !== null && nowMs >= delegation.expiresAtMs) {
    return { allowed: false, reason: "Delegation has expired" };
  }
  if (delegation.refundLimitMinor === null || amountMinor > delegation.refundLimitMinor) {
    return { allowed: false, reason: "Refund exceeds the delegated limit" };
  }
  return { allowed: true };
}

export function canApproveRefund(actor: Actor, storeId: string): boolean {
  return actor.role === "owner" && (actor.storeId === null || actor.storeId === storeId);
}
