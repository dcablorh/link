import { DomainError } from "./errors.js";
import { assertNonNegative, mulDivRoundHalfUp, powerOf10 } from "./money.js";

/**
 * Locked local-currency -> USDC quote.
 * Rate is stored as integer micro-USDC per 1 major unit of local currency (rateScale 6),
 * so no floating point touches the conversion.
 */
export interface FxQuote {
  id: string;
  localCurrency: string;
  localAmountMinor: bigint;
  localDecimals: number;
  assetCode: string;
  assetDecimals: number;
  rateScaled: bigint;
  rateScale: number;
  feeBps: number;
  assetAmountMinor: bigint;
  expiresAtMs: number;
  source: string;
  observedAtMs: number;
}

export interface CreateQuoteInput {
  id: string;
  localCurrency: string;
  localAmountMinor: bigint;
  localDecimals?: number;
  assetCode?: string;
  assetDecimals?: number;
  /** micro-USDC per 1 local currency unit, e.g. 0.085 USDC -> 85000n at scale 6 */
  rateScaled: bigint;
  rateScale?: number;
  feeBps?: number;
  ttlSeconds?: number;
  nowMs: number;
  source: string;
}

export function createQuote(input: CreateQuoteInput): FxQuote {
  assertNonNegative(input.localAmountMinor, "local amount");
  assertNonNegative(input.rateScaled, "rate");
  const localDecimals = input.localDecimals ?? 2;
  const assetDecimals = input.assetDecimals ?? 7;
  const rateScale = input.rateScale ?? 6;
  const feeBps = input.feeBps ?? 0;
  const ttlSeconds = input.ttlSeconds ?? 120;
  if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0 || ttlSeconds > 3600) {
    throw new DomainError("VALIDATION_ERROR", "Quote TTL must be between 1 and 3600 seconds");
  }
  if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 1000) {
    throw new DomainError("VALIDATION_ERROR", "Fee must be between 0 and 1000 bps");
  }

  // localMinor (10^localDecimals) * rateScaled (10^rateScale) -> asset major
  // then -> assetMinor (10^assetDecimals)
  const denominator = powerOf10(localDecimals) * powerOf10(rateScale);
  const baseMinor = mulDivRoundHalfUp(
    input.localAmountMinor * input.rateScaled,
    powerOf10(assetDecimals),
    denominator,
  );
  const feeMinor = mulDivRoundHalfUp(baseMinor, BigInt(feeBps), 10_000n);
  const assetAmountMinor = baseMinor + feeMinor;

  return {
    id: input.id,
    localCurrency: input.localCurrency.toUpperCase(),
    localAmountMinor: input.localAmountMinor,
    localDecimals,
    assetCode: input.assetCode ?? "USDC",
    assetDecimals,
    rateScaled: input.rateScaled,
    rateScale,
    feeBps,
    assetAmountMinor,
    expiresAtMs: input.nowMs + ttlSeconds * 1000,
    source: input.source,
    observedAtMs: input.nowMs,
  };
}

export function isQuoteExpired(quote: Pick<FxQuote, "expiresAtMs">, nowMs: number): boolean {
  return nowMs >= quote.expiresAtMs;
}

/** A stale quote can never authorize a new payment attempt. */
export function assertQuoteUsable(quote: FxQuote, nowMs: number): void {
  if (isQuoteExpired(quote, nowMs)) {
    throw new DomainError("QUOTE_EXPIRED", "This exchange-rate quote has expired. Request a new quote.", {
      expiresAtMs: quote.expiresAtMs,
      nowMs,
    });
  }
}

export function assertQuoteMatchesAmount(quote: FxQuote, expectedAssetMinor: bigint): void {
  if (quote.assetAmountMinor !== expectedAssetMinor) {
    throw new DomainError("QUOTE_MISMATCH", "Payment amount does not match the locked quote");
  }
}
