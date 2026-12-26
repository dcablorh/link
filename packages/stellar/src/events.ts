import { Address, scValToNative, xdr } from "@stellar/stellar-sdk";
import type { VerifiedPaymentEvent, AssetId } from "@sottolink/domain";
import { encodeMuxedContractAddress, parseDestination } from "./addresses.js";

// CAP-84 puts the base contract in topic 2 and to_muxed_id in the data map.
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
  const destination = addressFromScVal(topics[2]!);
  if (!from || !destination) return null;

  let amount = value;
  let to = destination;
  if (value.type === "scvMap") {
    const entries = value.map ?? [];
    const amountEntry = entries.find((entry) => safeSymbol(entry.key) === "amount");
    const muxedId = entries.find((entry) => safeSymbol(entry.key) === "to_muxed_id")?.val;
    if (!amountEntry) return null;
    amount = amountEntry.val;
    if (muxedId) {
      if (muxedId.type !== "scvU64") return null;
      try {
        const id = muxedId.u64;
        const address = Address.fromString(destination);
        if (address.type === "contract") {
          to = encodeMuxedContractAddress(destination, id);
        } else if (address.type !== "account") {
          return null;
        }
      } catch {
        return null;
      }
    }
  } else if (destination.startsWith("W")) {
    return null;
  }
  if (amount.type !== "scvI128") return null;
  const amountMinor = scValToNative(amount) as bigint;
  if (amountMinor <= 0n) return null;
  return { from, to, amountMinor };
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
