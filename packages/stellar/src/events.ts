import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import type { VerifiedPaymentEvent, AssetId } from "@sottolink/domain";
import { parseDestination } from "./addresses.js";

/**
 * Decodes an asset transfer event from the Stellar Asset Contract (SAC) transfer
 * event shape:
 *   topics: [symbol("transfer"), from: Address, to: Address]
 *   data:   amount: i128
 *
 * The `to` topic may be a CAP-84 muxed contract address (W...), which carries the
 * uint64 invoice id. This is the primary routing mechanism for SottoLink.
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

export function decodeSacTransfer(topics: xdr.ScVal[], value: xdr.ScVal): DecodedTransfer | null {
  if (topics.length < 3) return null;
  const fnName = safeSymbol(topics[0]!);
  if (fnName !== "transfer") return null;
  const from = addressFromScVal(topics[1]!);
  const to = addressFromScVal(topics[2]!);
  if (!from || !to) return null;
  let amount: bigint;
  try {
    const native = scValToNative(value);
    if (typeof native === "bigint") amount = native;
    else if (typeof native === "number" && Number.isInteger(native)) amount = BigInt(native);
    else if (typeof native === "string" && /^\d+$/.test(native)) amount = BigInt(native);
    else return null;
  } catch {
    return null;
  }
  if (amount < 0n) return null;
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
