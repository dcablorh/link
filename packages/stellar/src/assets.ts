import { Asset, StrKey } from "@stellar/stellar-sdk";
import { assetKey, type AssetId } from "@sottolink/domain";

export interface StellarAssetConfig {
  code: string;
  issuer?: string;
}

export function toAssetId(config: StellarAssetConfig): AssetId {
  if (config.code === "XLM" || config.code === "native") {
    return { kind: "native" };
  }
  if (!config.issuer) {
    throw new RangeError("A credit asset requires an issuer account");
  }
  if (!StrKey.isValidEd25519PublicKey(config.issuer)) {
    throw new RangeError("Asset issuer must be a valid G... account");
  }
  if (!/^[A-Za-z0-9]{1,12}$/.test(config.code)) {
    throw new RangeError("Asset code must be 1-12 alphanumeric characters");
  }
  return { kind: "credit", code: config.code, issuer: config.issuer };
}

export function toStellarAsset(asset: AssetId): Asset {
  switch (asset.kind) {
    case "native":
      return Asset.native();
    case "credit":
      return new Asset(asset.code!, asset.issuer!);
    default:
      throw new RangeError("Soroban contract assets cannot be converted to a classic Asset");
  }
}

export function readEnvAsset(codeEnv: string | undefined, issuerEnv: string | undefined, fallbackCode = "USDC"): AssetId {
  const code = (codeEnv ?? fallbackCode).trim();
  const issuer = (issuerEnv ?? "").trim();
  if (code === "XLM" || code === "native" || issuer === "") {
    if (issuer === "" && code !== "XLM" && code !== "native") {
      throw new RangeError(`Missing asset issuer for ${code}. Set the asset issuer in environment.`);
    }
    return { kind: "native" };
  }
  return toAssetId({ code, issuer });
}

/** Parse a Horizon payment operation's asset fields into our AssetId. */
export function assetFromHorizonFields(fields: {
  asset_type?: string;
  asset_code?: string;
  asset_issuer?: string;
}): AssetId | null {
  if (fields.asset_type === "native") return { kind: "native" };
  if (fields.asset_type === "credit_alphanum4" || fields.asset_type === "credit_alphanum12") {
    if (!fields.asset_code || !fields.asset_issuer) return null;
    return { kind: "credit", code: fields.asset_code, issuer: fields.asset_issuer };
  }
  if (fields.asset_type === "contract") {
    return null;
  }
  return null;
}

/** Stellar Asset Contract id for a classic asset (or the contract id itself for contract assets). */
export function sacContractId(asset: AssetId, passphrase: string): string {
  if (asset.kind === "contract") {
    if (!asset.contractId) throw new RangeError("Contract asset is missing its contract id");
    return asset.contractId;
  }
  return toStellarAsset(asset).contractId(passphrase);
}

export function describeAsset(asset: AssetId): string {
  return assetKey(asset);
}
