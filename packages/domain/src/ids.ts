import { randomBytes } from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** URL-safe base32 (Crockford-ish, no padding) encoding. */
export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += BASE32_ALPHABET[(value >>> bits) & 31];
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

/** Opaque, unguessable public identifier (128 bits). */
export function newOpaqueId(prefix: string): string {
  return `${prefix}_${base32Encode(randomBytes(16))}`;
}

export const MAX_UINT64 = (1n << 64n) - 1n;

/**
 * Allocate a CAP-84 muxed id in the uint64 range.
 * The database sequence is the source of truth for uniqueness; this helper only
 * validates range and produces a starting point for offline fixtures.
 */
export function assertValidInvoiceSeq(id: bigint): void {
  if (id < 1n || id > MAX_UINT64) {
    throw new RangeError("invoice sequence id must be between 1 and 2^64-1");
  }
}

export function randomInvoiceSeq(): bigint {
  // Keep the top bit clear so ids stay within signed 64-bit tooling.
  const bytes = randomBytes(8);
  let id = 0n;
  for (const byte of bytes) id = (id << 8n) | BigInt(byte);
  id &= (1n << 63n) - 1n;
  return id === 0n ? 1n : id;
}
