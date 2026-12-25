import { DomainError } from "./errors.js";

export interface RefundCapInput {
  /** Sum of verified payments allocated to the invoice (base units). */
  receivedMinor: bigint;
  /** Sum of already-confirmed refunds (base units). */
  refundedConfirmedMinor: bigint;
  /** Sum of pending/in-flight refunds (base units), counted against the cap. */
  refundedPendingMinor: bigint;
  /** New refund requested (base units). */
  requestedMinor: bigint;
}

export interface RefundCapResult {
  allowed: boolean;
  remainingMinor: bigint;
  reason?: "invalid_amount" | "exceeds_remaining" | "nothing_received";
}

export function checkRefundCap(input: RefundCapInput): RefundCapResult {
  const committed = input.refundedConfirmedMinor + input.refundedPendingMinor;
  const remainingMinor = input.receivedMinor > committed ? input.receivedMinor - committed : 0n;
  if (input.requestedMinor <= 0n) {
    return { allowed: false, remainingMinor, reason: "invalid_amount" };
  }
  if (input.receivedMinor <= 0n) {
    return { allowed: false, remainingMinor: 0n, reason: "nothing_received" };
  }
  if (input.requestedMinor > remainingMinor) {
    return { allowed: false, remainingMinor, reason: "exceeds_remaining" };
  }
  return { allowed: true, remainingMinor };
}

export function assertRefundAllowed(input: RefundCapInput): bigint {
  const result = checkRefundCap(input);
  if (!result.allowed) {
    throw new DomainError("OVER_REFUND", "Refund exceeds the remaining verified amount", {
      reason: result.reason,
      remainingMinor: result.remainingMinor.toString(),
    });
  }
  return result.remainingMinor;
}
