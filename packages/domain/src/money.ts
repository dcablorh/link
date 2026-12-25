/**
 * Exact integer money helpers. All settlement arithmetic uses bigint base units.
 * No floating point is ever used for amounts or rates.
 */

export type Minor = bigint;

const MINOR_RE = /^(0|[1-9][0-9]*)$/;

export function assertNonNegative(amount: bigint, label = "amount"): void {
  if (amount < 0n) {
    throw new RangeError(`${label} must not be negative`);
  }
}

/** Half-up integer division for non-negative numerators and positive denominators. */
export function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) throw new RangeError("denominator must be positive");
  if (numerator < 0n) throw new RangeError("numerator must not be negative");
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

export function mulDivRoundHalfUp(amount: bigint, numerator: bigint, denominator: bigint): bigint {
  assertNonNegative(amount, "amount");
  assertNonNegative(numerator, "numerator");
  return roundHalfUpDiv(amount * numerator, denominator);
}

export function powerOf10(exponent: number): bigint {
  if (!Number.isInteger(exponent) || exponent < 0 || exponent > 30) {
    throw new RangeError("exponent must be an integer between 0 and 30");
  }
  return 10n ** BigInt(exponent);
}

/**
 * Parse a decimal string (e.g. "1250.50") into integer minor units exactly.
 * Rejects extra precision instead of silently rounding.
 */
export function parseDecimalToMinor(value: string, decimals: number): bigint {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
    throw new RangeError("decimals must be between 0 and 18");
  }
  const trimmed = value.trim();
  const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) throw new RangeError("invalid decimal value");
  const whole = match[1] ?? "0";
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) {
    throw new RangeError(`value has more than ${decimals} decimal places`);
  }
  const padded = fraction.padEnd(decimals, "0");
  const minor = BigInt(whole) * powerOf10(decimals) + (padded.length > 0 ? BigInt(padded) : 0n);
  return minor;
}

/** Format integer minor units as a fixed-decimal string. */
export function formatMinor(amount: bigint, decimals: number): string {
  const negative = amount < 0n;
  const abs = negative ? -amount : amount;
  const base = powerOf10(decimals);
  const whole = abs / base;
  const fraction = (abs % base).toString().padStart(decimals, "0");
  const body = decimals === 0 ? whole.toString() : `${whole}.${fraction}`;
  return negative ? `-${body}` : body;
}

/** Parse integer minor units from a decimal string safely (no scientific notation). */
export function parseMinorString(value: string): bigint {
  if (!MINOR_RE.test(value)) throw new RangeError("invalid minor-unit string");
  return BigInt(value);
}

export interface AssetId {
  /** native = XLM steller network asset; credit = alphanum4/12; contract = Soroban token contract */
  kind: "native" | "credit" | "contract";
  code?: string;
  issuer?: string;
  contractId?: string;
}

export function assetKey(asset: AssetId): string {
  switch (asset.kind) {
    case "native":
      return "native";
    case "credit":
      return `credit:${asset.code}:${asset.issuer}`;
    case "contract":
      return `contract:${asset.contractId}`;
  }
}

export function sameAsset(a: AssetId, b: AssetId): boolean {
  return assetKey(a) === assetKey(b);
}

/** Human label for an asset, e.g. USDC:GISSUER... */
export function assetLabel(asset: AssetId): string {
  switch (asset.kind) {
    case "native":
      return "XLM (native)";
    case "credit":
      return `${asset.code}:${asset.issuer}`;
    case "contract":
      return `SAC ${asset.contractId}`;
  }
}
