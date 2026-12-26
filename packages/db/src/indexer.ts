import {
  createRpcServer,
  fetchTransferEvents,
  parseRpcEvent,
  resolveNetwork,
  sacContractId,
  verifyNetworkIdentity,
} from "@sottolink/stellar";
import type { NetworkId } from "@sottolink/domain";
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
  const assetContractId =
    options.assetContractId ?? getAssetContractId() ?? sacContractId(asset, network.passphrase);
  return {
    network,
    networkId: network.name as NetworkId,
    contractId,
    assetContractId,
    asset,
  };
}

/** Fetch and process one page of SAC transfer events, persisting the durable cursor. */
export async function runIndexerOnce(db: Db, options: IndexerOptions = {}): Promise<IndexerSnapshot> {
  const config = resolveIndexerConfig(options);
  const state = await getIndexerState(db);

  const cursor = state.cursor ?? undefined;
  let startLedger = options.startLedger ?? (state.lastLedger !== null ? state.lastLedger + 1 : undefined);
  if (!cursor && startLedger === undefined) {
    const health = await createRpcServer(config.network).getHealth();
    const configuredStart = Number(process.env.INDEXER_START_LEDGER);
    startLedger = Number.isSafeInteger(configuredStart) && configuredStart > 0
      ? configuredStart
      : Math.max(health.oldestLedger, health.latestLedger - 100);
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
    cursor: page.cursor || cursor || null,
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
