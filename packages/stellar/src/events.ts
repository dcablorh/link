import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import type { VerifiedPaymentEvent, AssetId } from "@sottolink/domain";
import { encodeMuxedContractAddress, isContractAddress, parseDestination } from "./addresses.js";

/**
 * Decodes an asset transfer event from the Stellar Asset Contract (SAC).
 *
 * Supports both SAC transfer event shapes:
 * 1. Protocol 23+/30 CAP-67 + CAP-84 muxed transfer shape (observed live on Testnet):
 *      topics: [symbol("transfer"), from: Address, to: Address (C... or G...), asset?: string]
 *      data:   Map { amount: i128, to_muxed_id?: u64 | string | Bytes }
 *    When `to` is a `C...` contract address and `to_muxed_id` is a positive uint64,
 *    the destination is reconstructed as the CAP-84 `W...` muxed contract address.
 * 2. Classic SAC transfer shape:
 *      topics: [symbol("transfer"), from: Address, to: Address (G..., C..., or W...)]
 *      data:   amount: i128
 */
export interface SacTransferInput {
  network: VerifiedPaymentEvent["network"];
  txHash: string;
  eventIndex: number;
  ledgerSequence: number;
  ledgerCloseTimeMs: bigint;
  asset: AssetId;
  topic: xdr.ScVal[];
  value: xdr.ScVal;
  successful?: boolean;
}

export interface DecodedTransfer {
  from: string;
  to: string;
  amountMinor: bigint;
}

function toBigIntAmount(val: unknown): bigint | null {
  if (typeof val === "bigint") return val;
  if (typeof val === "number" && Number.isInteger(val)) return BigInt(val);
  if (typeof val === "string" && /^[0-9]+$/.test(val)) return BigInt(val);
  return null;
}

export function decodeSacTransfer(topics: xdr.ScVal[], value: xdr.ScVal): DecodedTransfer | null {
  if (topics.length < 3) return null;
  const fnName = safeSymbol(topics[0]!);
  if (fnName !== "transfer") return null;
  const from = addressFromScVal(topics[1]!);
  const rawTo = addressFromScVal(topics[2]!);
  if (!from || !rawTo) return null;

  let amount: bigint | null = null;
  let toMuxedId: bigint | null = null;

  try {
    const native = scValToNative(value);
    const direct = toBigIntAmount(native);
    if (direct !== null) {
      amount = direct;
    } else if (native && typeof native === "object") {
      const record = native as Record<string, unknown>;
      amount = toBigIntAmount(record.amount);
      if (record.to_muxed_id !== undefined && record.to_muxed_id !== null) {
        toMuxedId = toBigIntAmount(record.to_muxed_id);
      }
    }
  } catch {
    return null;
  }

  if (amount === null || amount <= 0n) return null;

  let to = rawTo;
  if (toMuxedId !== null && toMuxedId > 0n && isContractAddress(rawTo)) {
    try {
      to = encodeMuxedContractAddress(rawTo, toMuxedId);
    } catch {
      // Keep rawTo if toMuxedId is out of uint64 range
    }
  }

  return { from, to, amountMinor: amount };
}

function safeSymbol(val: xdr.ScVal): string | null {
  try {
    const native = scValToNative(val);
    return typeof native === "string" ? native : null;
  } catch {
    return null;
  }
}

function addressFromScVal(val: xdr.ScVal): string | null {
  try {
    return Address.fromScVal(val).toString();
  } catch {
    return null;
  }
}

export function toVerifiedPaymentEvent(input: SacTransferInput): VerifiedPaymentEvent | null {
  const decoded = decodeSacTransfer(input.topic, input.value);
  if (!decoded) return null;
  let destination;
  try {
    destination = parseDestination(decoded.to);
  } catch {
    return null;
  }
  return {
    network: input.network,
    txHash: input.txHash,
    eventIndex: input.eventIndex,
    ledgerSequence: input.ledgerSequence,
    ledgerCloseTimeMs: input.ledgerCloseTimeMs,
    asset: input.asset,
    from: decoded.from,
    destination,
    amountMinor: decoded.amountMinor,
    successful: input.successful ?? true,
    reference: null,
  };
}

export interface RpcEventLike {
  txHash: string;
  ledger: number;
  ledgerClosedAt: string;
  transactionIndex?: number;
  operationIndex?: number;
  topic: xdr.ScVal[];
  value: xdr.ScVal;
}

export function parseRpcEvent(
  event: RpcEventLike,
  asset: AssetId,
  network: VerifiedPaymentEvent["network"],
): VerifiedPaymentEvent | null {
  const decoded = decodeSacTransfer(event.topic, event.value);
  if (!decoded) return null;
  let destination;
  try {
    destination = parseDestination(decoded.to);
  } catch {
    return null;
  }
  const eventIndex = (event.transactionIndex ?? 0) * 1000 + (event.operationIndex ?? 0);
  return {
    network,
    txHash: event.txHash,
    eventIndex,
    ledgerSequence: event.ledger,
    ledgerCloseTimeMs: parseLedgerCloseTimeMs(event.ledgerClosedAt),
    asset,
    from: decoded.from,
    destination,
    amountMinor: decoded.amountMinor,
    successful: true,
    reference: null,
  };
}

/**
 * CAP-88 ledgers carry millisecond timestamps; RPC exposes `ledgerClosedAt` as an
 * ISO string. Parsing preserves millisecond precision when present and falls back
 * to whole seconds, never to client time.
 */
export function parseLedgerCloseTimeMs(ledgerClosedAt: string): bigint {
  const ms = Date.parse(ledgerClosedAt);
  if (Number.isFinite(ms)) return BigInt(ms);
  const numeric = Number(ledgerClosedAt);
  if (Number.isFinite(numeric)) {
    return numeric > 10_000_000_000 ? BigInt(Math.trunc(numeric)) : BigInt(Math.trunc(numeric * 1000));
  }
  throw new RangeError(`Unparseable ledger close time: ${ledgerClosedAt}`);
}
