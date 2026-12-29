import {
  createRpcServer,
  CIRCLE_TESTNET_USDC_ISSUER,
  fetchTransferEvents,
  parseRpcEvent,
  resolveNetwork,
  sacContractId,
  verifyNetworkIdentity,
} from "@sottolink/stellar";
import type { AssetId, NetworkId } from "@sottolink/domain";
import type { Db } from "./client.js";
import { getIndexerState, setIndexerState } from "./reports.js";
import { getAssetContractId, getContractId, getSettlementAssetFromEnv } from "./config.js";
import { processVerifiedPayment } from "./payments.js";
import { confirmRefundByTxHash, markRefundFailed } from "./refunds.js";

export interface IndexerOptions {
  assetContractId?: string;
  startLedger?: number;
  limit?: number;
}

export interface IndexerSnapshot {
  credited: number;
  exceptions: number;
  rejected: number;
  duplicates: number;
  scanned: number;
  latestLedger: number;
}

export interface ResolvedIndexerConfig {
  network: ReturnType<typeof resolveNetwork>;
  networkId: NetworkId;
  contractId: string;
  assetContractId: string;
  asset: NonNullable<ReturnType<typeof getSettlementAssetFromEnv>>;
}

export function resolveIndexerConfig(options: IndexerOptions = {}): ResolvedIndexerConfig {
  const network = resolveNetwork();
  const contractId = getContractId();
  const asset = getSettlementAssetFromEnv();
  if (!contractId) {
    throw new Error("SottoLink routing contract is not configured (NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID)");
  }
  if (!asset) {
    throw new Error("Settlement asset is not configured (SETTLEMENT_ASSET_ISSUER / SETTLEMENT_ASSET_CODE)");
  }
  const derived = sacContractId(asset, network.passphrase);
  const assetContractId = options.assetContractId ?? getAssetContractId() ?? derived;
  if (assetContractId !== derived) throw new Error("Configured SAC does not match the declared settlement asset");
  return {
    network,
    networkId: network.name as NetworkId,
    contractId,
    assetContractId,
    asset,
  };
}

/** Durable cursor is keyed by network + router + exact SAC, never token code alone. */
export function indexerRouteId(networkId: NetworkId, contractId: string, assetContractId: string): string {
  return `sac_transfer:${networkId}:${contractId}:${assetContractId}`;
}

export async function listIndexerRoutes(db: Db): Promise<ResolvedIndexerConfig[]> {
  // Only routers a store currently uses. Old invoices can still name a retired router,
  // and scanning it again would add old payments back as new review items.
  const network = resolveNetwork();
  const rows = await db.query<{ contract_id: string; kind: AssetId["kind"]; code: string; issuer: string | null }>(
    `select distinct contract_id, settlement_asset_kind as kind, settlement_asset_code as code, settlement_asset_issuer as issuer
       from stores where contract_id is not null`,
  );
  const routes = new Map<string, ResolvedIndexerConfig>();
  for (const row of rows.rows) {
    if (row.issuer === CIRCLE_TESTNET_USDC_ISSUER && network.name !== "testnet") continue;
    const asset: AssetId = row.kind === "native" ? { kind: "native" } :
      row.kind === "contract" ? { kind: "contract", contractId: row.issuer! } :
      { kind: "credit", code: row.code, issuer: row.issuer! };
    const assetContractId = sacContractId(asset, network.passphrase);
    const route = { network, networkId: network.name as NetworkId, contractId: row.contract_id, assetContractId, asset };
    routes.set(indexerRouteId(route.networkId, route.contractId, assetContractId), route);
  }
  if (!routes.size && getContractId() && getSettlementAssetFromEnv()) {
    const route = resolveIndexerConfig();
    routes.set(indexerRouteId(route.networkId, route.contractId, route.assetContractId), route);
  }
  return [...routes.values()];
}

/** Existing legacy environment cursor is inherited only by its exact old route. */
export async function runIndexerOnce(db: Db, options: IndexerOptions = {}): Promise<IndexerSnapshot> {
  const routes = (await listIndexerRoutes(db)).filter(route => !options.assetContractId || options.assetContractId === route.assetContractId);
  const totals: IndexerSnapshot = { credited: 0, exceptions: 0, rejected: 0, duplicates: 0, scanned: 0, latestLedger: 0 };
  let succeeded = 0;
  let lastError: unknown;
  for (const config of routes) {
    try {
      const result = await runIndexerRoute(db, config, options);
      for (const key of ["credited","exceptions","rejected","duplicates","scanned"] as const) totals[key] += result[key];
      totals.latestLedger = Math.max(totals.latestLedger, result.latestLedger);
      succeeded++;
    } catch (error) {
      lastError = error;
      console.warn("[indexer] isolated route skipped", indexerRouteId(config.networkId, config.contractId, config.assetContractId), error instanceof Error ? error.message : error);
    }
  }
  if (!succeeded && lastError) throw lastError;
  return totals;
}

async function runIndexerRoute(db: Db, config: ResolvedIndexerConfig, options: IndexerOptions) {
  const id = indexerRouteId(config.networkId, config.contractId, config.assetContractId);
  let state = await getIndexerState(db, id);
  let legacy = false;
  if (getContractId() === config.contractId && getSettlementAssetFromEnv()) {
    const legacyConfig = resolveIndexerConfig();
    legacy = legacyConfig.assetContractId === config.assetContractId;
  }
  if (legacy && state.cursor === null && state.lastLedger === null) state = await getIndexerState(db);

  const cursor = state.cursor ?? undefined;
  let startLedger = options.startLedger ?? (state.lastLedger !== null ? state.lastLedger + 1 : undefined);
  if (!cursor && startLedger === undefined) {
    const health = await createRpcServer(config.network).getHealth();
    const configuredStart = Number(process.env.INDEXER_START_LEDGER);
    startLedger = legacy && Number.isSafeInteger(configuredStart) && configuredStart > 0
      ? Math.max(health.oldestLedger, configuredStart) : health.oldestLedger;
  }

  const page = await fetchTransferEvents(
    {
      asset: config.asset,
      assetContractId: config.assetContractId,
      destinationContractId: config.contractId,
      cursor,
      startLedger,
      limit: options.limit ?? 100,
    },
    config.network,
  );

  const snapshot: IndexerSnapshot = {
    credited: 0,
    exceptions: 0,
    rejected: 0,
    duplicates: 0,
    scanned: page.events.length,
    latestLedger: page.latestLedger,
  };

  for (const rawEvent of page.events) {
    if (rawEvent.inSuccessfulContractCall === false) continue;
    const verified = parseRpcEvent(
      {
        txHash: rawEvent.txHash,
        ledger: rawEvent.ledger,
        ledgerClosedAt: rawEvent.ledgerClosedAt,
        transactionIndex: rawEvent.transactionIndex,
        operationIndex: rawEvent.operationIndex,
        topic: rawEvent.topic,
        value: rawEvent.value,
      },
      config.asset,
      config.networkId,
    );
    if (!verified) continue;
    const result = await processVerifiedPayment(db, verified, {
      network: config.networkId,
      contractId: config.contractId,
    });
    if (result.duplicate) snapshot.duplicates += 1;
    else if (result.decision.kind === "allocated") snapshot.credited += 1;
    else if (result.decision.kind === "exception") snapshot.exceptions += 1;
    else if (result.decision.kind === "rejected") snapshot.rejected += 1;
  }

  await setIndexerState(db, {
    id, cursor: page.cursor || cursor || null,
    lastLedger: page.latestLedger,
  });
  return snapshot;
}

export async function confirmSubmittedRefunds(db: Db): Promise<{ confirmed: number; failed: number; pending: number }> {
  const network = resolveNetwork();
  const server = createRpcServer(network);
  const res = await db.query("select id, tx_hash from refunds where status='submitted' and tx_hash is not null");
  let confirmed = 0;
  let failed = 0;
  let pending = 0;
  for (const row of res.rows as { id: string; tx_hash: string }[]) {
    try {
      const tx = await server.getTransaction(row.tx_hash);
      if (tx.status === "SUCCESS") {
        await confirmRefundByTxHash(db, row.tx_hash);
        confirmed += 1;
      } else if (tx.status === "FAILED") {
        await markRefundFailed(db, row.id, "Transaction failed on ledger");
        failed += 1;
      } else {
        pending += 1;
      }
    } catch {
      pending += 1;
    }
  }
  return { confirmed, failed, pending };
}

export async function expireOverdueInvoices(db: Db): Promise<number> {
  const res = await db.query(
    `update invoices set status='expired', updated_at=now(), version=version+1
      where status='open' and received_minor=0 and due_at_ms is not null and due_at_ms < $1
      returning id`,
    [String(Date.now())],
  );
  return res.rows.length;
}

export async function smokeNetwork(): Promise<void> {
  const network = resolveNetwork();
  const identity = await verifyNetworkIdentity(network);
  console.log(JSON.stringify({ network: network.name, ...identity }, null, 2));
  if (!identity.matchesExpected) throw new Error("RPC network passphrase mismatch");
  if (!identity.protocolSupported) throw new Error("RPC protocol version is below the required baseline");
}
