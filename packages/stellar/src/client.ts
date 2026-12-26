import {
  Address,
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  rpc,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import type { AssetId } from "@sottolink/domain";
import { EXPECTED_PROTOCOL_VERSION, type NetworkConfig, resolveNetwork } from "./network.js";
import { assetKey } from "@sottolink/domain";

export interface NetworkIdentity {
  passphrase: string;
  protocolVersion: number;
  latestLedger: number;
  matchesExpected: boolean;
  protocolSupported: boolean;
}

export function createRpcServer(config: NetworkConfig = resolveNetwork()): rpc.Server {
  return new rpc.Server(config.rpcUrl, { allowHttp: config.rpcUrl.startsWith("http://") });
}

export function createHorizonServer(config: NetworkConfig = resolveNetwork()): Horizon.Server {
  return new Horizon.Server(config.horizonUrl);
}

/** Minimal compatibility spike: verify RPC identity, passphrase and protocol version. */
export async function verifyNetworkIdentity(config: NetworkConfig = resolveNetwork()): Promise<NetworkIdentity> {
  const server = createRpcServer(config);
  const network = await server.getNetwork();
  const health = await server.getHealth();
  const protocolVersion = Number.parseInt(network.protocolVersion, 10);
  return {
    passphrase: network.passphrase,
    protocolVersion,
    latestLedger: health.latestLedger,
    matchesExpected: network.passphrase === config.passphrase,
    protocolSupported: protocolVersion >= EXPECTED_PROTOCOL_VERSION,
  };
}

export interface FetchEventsOptions {
  asset: AssetId;
  /** The contract whose transfer events we index. For a credit asset this is its SAC id. */
  assetContractId: string;
  destinationContractId?: string;
  startLedger?: number;
  cursor?: string;
  limit?: number;
}

export interface FetchedEvents {
  events: rpc.Api.EventResponse[];
  cursor: string;
  latestLedger: number;
}

/**
 * Fetch SAC transfer events. The SAC emits transfer events with topics
 * [symbol("transfer"), from, to], so filtering by topic0 keeps the stream small.
 */
export async function fetchTransferEvents(
  options: FetchEventsOptions,
  config: NetworkConfig = resolveNetwork(),
): Promise<FetchedEvents> {
  const server = createRpcServer(config);
  const transferTopic = xdr.ScVal.scvSymbol("transfer");
  const symbol = transferTopic.toXDR("base64");
  const topics = options.destinationContractId
    ? [symbol, "*", Address.fromString(options.destinationContractId).toScVal().toXDR("base64"), "**"]
    : [symbol, "**"];
  const filters: rpc.Api.EventFilter[] = [
    {
      type: "contract",
      contractIds: [options.assetContractId],
      topics: [topics],
    },
  ];
  const limit = options.limit ?? 100;
  const response = options.cursor
    ? await server.getEvents({ filters, limit, cursor: options.cursor })
    : await server.getEvents({ filters, limit, startLedger: options.startLedger ?? 1 });

  return {
    events: response.events ?? [],
    cursor: response.cursor ?? options.cursor ?? "",
    latestLedger: response.latestLedger,
  };
}

export interface AccountInfo {
  accountId: string;
  sequence: string;
  available: boolean;
}

export async function getAccountInfo(publicKey: string, config: NetworkConfig = resolveNetwork()): Promise<AccountInfo | null> {
  const horizon = createHorizonServer(config);
  try {
    const account = await horizon.loadAccount(publicKey);
    return { accountId: account.account_id, sequence: account.sequenceNumber(), available: true };
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    throw err;
  }
}

/** Fund a testnet account via friendbot. Only valid on testnet. */
export async function fundTestnetAccount(publicKey: string, config: NetworkConfig = resolveNetwork()): Promise<boolean> {
  if (config.name !== "testnet") throw new Error("Friendbot is only available on testnet");
  const response = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`);
  if (!response.ok && response.status !== 400) {
    throw new Error(`Friendbot funding failed with status ${response.status}`);
  }
  return response.ok;
}

export interface NativePaymentInput {
  sourceSecret: string;
  destination: string;
  amount: string;
  asset: { code: string; issuer: string } | "native";
  memoText?: string;
  network: NetworkConfig;
}

export interface BuiltTransaction {
  xdr: string;
  hash: string;
  fee: string;
  sequence: string;
}

/** Builds (and for testnet scripts, signs) a classic payment transaction. */
export async function buildAndSignPayment(input: NativePaymentInput): Promise<BuiltTransaction> {
  const source = Keypair.fromSecret(input.sourceSecret);
  const horizon = createHorizonServer(input.network);
  const account = await horizon.loadAccount(source.publicKey());
  const asset =
    input.asset === "native"
      ? Asset.native()
      : new Asset(input.asset.code, input.asset.issuer);
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: input.network.passphrase,
  }).addOperation(
    Operation.payment({
      destination: input.destination,
      asset,
      amount: input.amount,
    }),
  );
  if (input.memoText) builder.addMemo(Memo.text(input.memoText));
  const tx = builder.setTimeout(60).build();
  tx.sign(source);
  return {
    xdr: tx.toXDR(),
    hash: Buffer.from(tx.hash()).toString("hex"),
    fee: String(Number(tx.fee) * 1e-7),
    sequence: account.sequenceNumber(),
  };
}

export { Networks, Keypair };
export function assetContractPlaceholder(): string {
  return assetKey({ kind: "native" });
}
