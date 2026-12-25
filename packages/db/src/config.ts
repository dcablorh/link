import { resolveNetwork, type NetworkConfig } from "@sottolink/stellar";
import type { AssetId } from "@sottolink/domain";

export interface FxRateConfig {
  rateScaled: bigint;
  rateScale: number;
  feeBps: number;
  source: string;
  ttlSeconds: number;
}

/** Fixed, disclosed reference rate for testnet demos. Not a live market feed. */
export function getFxRate(): FxRateConfig {
  const raw = process.env.FX_RATE_SCALED;
  const rateScaled = raw && /^\d+$/.test(raw) ? BigInt(raw) : 85000n; // 0.085 USDC per GHS
  return {
    rateScaled,
    rateScale: 6,
    feeBps: Number(process.env.FX_FEE_BPS ?? "0"),
    source: process.env.FX_RATE_SOURCE ?? "Testnet reference fixture (manual, not a live feed)",
    ttlSeconds: Number(process.env.FX_QUOTE_TTL_SECONDS ?? "180"),
  };
}

export function getContractId(): string | null {
  const id = (process.env.NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID ?? process.env.SOTTOLINK_CONTRACT_ID ?? "").trim();
  return id.length > 0 ? id : null;
}

export function getIndexerConfig(): { network: NetworkConfig; contractId: string | null } {
  return { network: resolveNetwork(), contractId: getContractId() };
}

export function getSettlementAssetFromEnv(): AssetId | null {
  const kind = (process.env.SETTLEMENT_ASSET_KIND ?? "credit").toLowerCase();
  if (kind === "native") return { kind: "native" };
  const code = (process.env.SETTLEMENT_ASSET_CODE ?? process.env.NEXT_PUBLIC_USDC_ASSET_CODE ?? "USDC").trim();
  const issuer = (process.env.SETTLEMENT_ASSET_ISSUER ?? process.env.NEXT_PUBLIC_USDC_ASSET_ISSUER ?? "").trim();
  if (!issuer) return null;
  return { kind: "credit", code, issuer };
}

export function getAssetContractId(): string | null {
  const id = (process.env.SETTLEMENT_ASSET_CONTRACT_ID ?? "").trim();
  return id.length > 0 ? id : null;
}

/** Server-side signing secret for session/CSRF tokens. */
export function getAppSecret(): string {
  const value = process.env.APP_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_SECRET must be set in production");
  }
  return "sottolink-local-development-only";
}
