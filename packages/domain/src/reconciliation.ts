import { DomainError } from "./errors.js";
import {
  type AssetId,
  sameAsset,
  assetLabel,
} from "./money.js";
import {
  outstandingMinor,
  type InvoiceStatus,
  isPayableStatus,
  assertTransitionInvoice,
} from "./invoice.js";

export type NetworkId = "testnet" | "public" | "futurenet" | "local";

/** Destination reference resolved from a payment's `to` address (CAP-84 W address => muxed_contract). */
export type DestinationRef =
  | { kind: "muxed_contract"; contractId: string; invoiceId: bigint }
  | { kind: "contract"; contractId: string }
  | { kind: "account"; address: string };

export interface VerifiedPaymentEvent {
  network: NetworkId;
  txHash: string;
  /** Operation index or contract event index within the transaction. */
  eventIndex: number;
  ledgerSequence: number;
  /** CAP-88 millisecond ledger timestamp (falls back to closeTime*1000 on older ledgers). */
  ledgerCloseTimeMs: bigint;
  asset: AssetId;
  from: string;
  destination: DestinationRef;
  amountMinor: bigint;
  successful: boolean;
  /** Raw reference extracted from transaction/event, if any. */
  reference?: string | null;
}

export interface InvoiceForReconcile {
  id: string;
  invoiceSeq: bigint;
  status: InvoiceStatus;
  localCurrency: string;
  asset: AssetId;
  totalMinor: bigint;
  receivedMinor: bigint;
  dueAtMs: number | null;
  contractId: string;
  /** Merchant settlement contract/account that must match the payment destination. */
  settlementAddress: string;
}

export interface ReconcileConfig {
  network: NetworkId;
  /** The single Soroban contract that owns invoice routing for this environment. */
  contractId: string;
}

export interface ExistingLedgerEvent {
  network: NetworkId;
  txHash: string;
  eventIndex: number;
}

export type ReconcileDecision =
  | { kind: "duplicate"; reason: string }
  | { kind: "rejected"; reason: "unsuccessful" | "wrong_network" | "wrong_asset" | "wrong_destination" | "zero_amount" }
  | {
      kind: "exception";
      reason: "unknown_reference" | "overpayment" | "invoice_not_payable" | "wrong_asset";
      appliedMinor: bigint;
      excessMinor: bigint;
      detail: string;
    }
  | {
      kind: "allocated";
      appliedMinor: bigint;
      excessMinor: bigint;
      late: boolean;
      previousStatus: InvoiceStatus;
      newStatus: InvoiceStatus;
      receivedMinor: bigint;
    };

export function eventIdentity(event: Pick<VerifiedPaymentEvent, "network" | "txHash" | "eventIndex">): string {
  return `${event.network}:${event.txHash.toLowerCase()}:${event.eventIndex}`;
}

/**
 * Deterministic reconciliation decision for a verified finalized payment event.
 * Callers must persist ledger events under a unique (network, tx_hash, event_index)
 * constraint and apply the returned allocation in the same database transaction.
 */
export function reconcilePayment(
  event: VerifiedPaymentEvent,
  invoice: InvoiceForReconcile | null,
  config: ReconcileConfig,
  alreadyProcessed?: ExistingLedgerEvent | null,
): ReconcileDecision {
  if (alreadyProcessed) {
    return { kind: "duplicate", reason: "Ledger event was already processed" };
  }
  if (!event.successful) {
    return { kind: "rejected", reason: "unsuccessful" };
  }
  if (event.amountMinor <= 0n) {
    return { kind: "rejected", reason: "zero_amount" };
  }
  if (event.network !== config.network) {
    return { kind: "rejected", reason: "wrong_network" };
  }

  // Resolve reference + validate CAP-84 muxed contract routing.
  let referenceId: bigint | null = null;
  if (event.destination.kind === "muxed_contract") {
    if (event.destination.contractId !== config.contractId) {
      return { kind: "rejected", reason: "wrong_destination" };
    }
    referenceId = event.destination.invoiceId;
  } else if (event.destination.kind === "contract") {
    if (event.destination.contractId !== config.contractId) {
      return { kind: "rejected", reason: "wrong_destination" };
    }
    // No invoice id in the destination -> attempt explicit reference (fallback).
    referenceId = parseReference(event.reference);
  } else {
    // Legacy account destination is only valid if it matches the configured settlement address.
    if (event.destination.address !== config.contractId && event.destination.address !== invoice?.settlementAddress) {
      return { kind: "rejected", reason: "wrong_destination" };
    }
    referenceId = parseReference(event.reference);
  }

  if (referenceId === null || referenceId <= 0n) {
    return {
      kind: "exception",
      reason: "unknown_reference",
      appliedMinor: 0n,
      excessMinor: event.amountMinor,
      detail: "Payment has no invoice reference. It is held in the exception queue and not credited.",
    };
  }

  if (!invoice || invoice.invoiceSeq !== referenceId) {
    return {
      kind: "exception",
      reason: "unknown_reference",
      appliedMinor: 0n,
      excessMinor: event.amountMinor,
      detail: `No invoice matches reference ${referenceId.toString()}. It is held in the exception queue.`,
    };
  }

  if (invoice.contractId !== config.contractId) {
    return { kind: "rejected", reason: "wrong_destination" };
  }

  if (!sameAsset(event.asset, invoice.asset)) {
    return { kind: "exception", reason: "wrong_asset", appliedMinor: 0n, excessMinor: event.amountMinor, detail: `Expected ${assetLabel(invoice.asset)} but received ${assetLabel(event.asset)}. Not credited.` };
  }

  if (!isPayableStatus(invoice.status)) {
    return {
      kind: "exception",
      reason: "invoice_not_payable",
      appliedMinor: 0n,
      excessMinor: event.amountMinor,
      detail: `Invoice ${invoice.id} is ${invoice.status} and cannot accept another payment.`,
    };
  }

  const expected = outstandingMinor(invoice.totalMinor, invoice.receivedMinor);
  const applied = event.amountMinor >= expected ? expected : event.amountMinor;
  const excess = event.amountMinor - applied;
  const receivedMinor = invoice.receivedMinor + applied;
  const newStatus: InvoiceStatus = receivedMinor >= invoice.totalMinor ? "paid" : "partially_paid";
  assertTransitionInvoice(invoice.status, newStatus);
  const late = invoice.dueAtMs !== null && Number(event.ledgerCloseTimeMs) > invoice.dueAtMs;

  if (excess > 0n) {
    // The invoice is settled for its outstanding amount; the excess is never credited to another invoice.
    return {
      kind: "exception",
      reason: "overpayment",
      appliedMinor: applied,
      excessMinor: excess,
      detail: `Invoice ${invoice.id} settled. Excess of ${excess.toString()} minor units is held for review or refund.`,
    };
  }

  return {
    kind: "allocated",
    appliedMinor: applied,
    excessMinor: 0n,
    late,
    previousStatus: invoice.status,
    newStatus,
    receivedMinor,
  };
}

export function parseReference(reference: string | null | undefined): bigint | null {
  if (!reference) return null;
  const trimmed = reference.trim();
  if (!/^[0-9]{1,20}$/.test(trimmed)) return null;
  try {
    const value = BigInt(trimmed);
    if (value <= 0n || value > (1n << 64n) - 1n) return null;
    return value;
  } catch {
    return null;
  }
}

export function assertReconcileDecisionValid(decision: ReconcileDecision): void {
  if (decision.kind === "allocated" || decision.kind === "exception") {
    if (decision.appliedMinor < 0n || decision.excessMinor < 0n) {
      throw new DomainError("VALIDATION_ERROR", "Reconciliation produced a negative amount");
    }
  }
}
