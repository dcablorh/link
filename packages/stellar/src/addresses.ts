import { Address, StrKey } from "@stellar/stellar-sdk";
import { assertValidInvoiceSeq, type DestinationRef } from "@sottolink/domain";

const UINT64_MAX = (1n << 64n) - 1n;

/**
 * Builds a CAP-84 muxed contract address ("W..." strkey): a 32-byte contract id
 * followed by a big-endian uint64 invoice/muxed id, exactly as packMuxedContract
 * in js-stellar-base does.
 */
export function encodeMuxedContractAddress(contractId: string, invoiceId: bigint): string {
  if (!StrKey.isValidContract(contractId)) {
    throw new RangeError("contractId must be a valid C... contract address");
  }
  assertValidInvoiceSeq(invoiceId);
  const contractBytes = StrKey.decodeContract(contractId);
  const packed = new Uint8Array(40);
  packed.set(contractBytes, 0);
  new DataView(packed.buffer).setBigUint64(32, invoiceId);
  return Address.muxedContract(packed).toString();
}

export function isMuxedContractAddress(address: string): boolean {
  try {
    return Address.fromString(address).type === "muxedContract";
  } catch {
    return false;
  }
}

export function isContractAddress(address: string): boolean {
  return StrKey.isValidContract(address);
}

export function isAccountAddress(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address);
}

/**
 * Parses any Stellar address string using the SDK (never trusts the prefix
 * alone) and maps it to the domain destination reference.
 */
export function parseDestination(address: string): DestinationRef {
  const parsed = Address.fromString(address);
  switch (parsed.type) {
    case "muxedContract": {
      const sc = parsed.toScAddress();
      if (sc.type !== "scAddressTypeMuxedContract") throw new Error("unexpected address variant");
      const contractId = StrKey.encodeContract(sc.muxedContract.contractId.value);
      const invoiceId = BigInt(sc.muxedContract.id.toString());
      return { kind: "muxed_contract", contractId, invoiceId };
    }
    case "contract":
      return { kind: "contract", contractId: parsed.toString() };
    case "account":
    case "muxedAccount":
      return { kind: "account", address: parsed.toString() };
    default:
      throw new Error(`Unsupported destination address type: ${parsed.type}`);
  }
}

export function assertValidInvoiceId(invoiceId: bigint): void {
  if (invoiceId <= 0n || invoiceId > UINT64_MAX) {
    throw new RangeError("invoice id must be between 1 and 2^64-1");
  }
}
