import { parseAmountToMinor } from "./client";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Validate Stellar account (G...) and muxed account (M...) addresses, including checksum. */
export function isRefundAddress(input: string): boolean {
  const value = input.trim();
  const muxed = value.startsWith("M");
  if (!muxed && !value.startsWith("G")) return false;
  if (value.length !== (muxed ? 69 : 56)) return false;
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of value) {
    const n = BASE32.indexOf(ch);
    if (n < 0) return false;
    buffer = (buffer << 5) | n;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 255);
    }
    buffer &= (1 << bits) - 1;
  }
  if (buffer !== 0 || bytes.length !== (muxed ? 43 : 35)) return false;
  if (bytes[0] !== (muxed ? 12 << 3 : 6 << 3)) return false;
  let crc = 0;
  for (const byte of bytes.slice(0, -2)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  const checksum = bytes[bytes.length - 2]! | (bytes[bytes.length - 1]! << 8);
  return crc === checksum;
}

export function refundRemaining(receivedMinor: string | bigint, committedMinor: string | bigint): string {
  const received = BigInt(receivedMinor);
  const committed = BigInt(committedMinor);
  return (received > committed ? received - committed : 0n).toString();
}

export function validateRefundAmount(amount: string, decimals: number, assetCode: string, cap: string): { minor: string | null; error: string | null } {
  const minor = parseAmountToMinor(amount, decimals);
  if (!minor || BigInt(minor) <= 0n) {
    return { minor: null, error: `Enter a valid ${assetCode} amount greater than zero, with up to 2 decimal places.` };
  }
  if (BigInt(minor) > BigInt(cap)) {
    return { minor, error: "This amount is more than the amount still available to refund." };
  }
  return { minor, error: null };
}
