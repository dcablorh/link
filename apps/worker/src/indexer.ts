import type { Db } from "@sottolink/db";
import {
  confirmSubmittedRefunds,
  expireOverdueInvoices,
  resolveIndexerConfig,
  runIndexerOnce,
  smokeNetwork,
} from "@sottolink/db";

export {
  confirmSubmittedRefunds,
  expireOverdueInvoices,
  resolveIndexerConfig,
  runIndexerOnce,
  smokeNetwork,
};

export async function runIndexerLoop(
  db: Db,
  options: { pollIntervalMs?: number; maxIterations?: number } = {},
): Promise<void> {
  const pollIntervalMs = options.pollIntervalMs ?? Number(process.env.INDEXER_POLL_INTERVAL_MS ?? "5000");
  let iterations = 0;
  let stopping = false;
  process.on("SIGINT", () => {
    stopping = true;
  });
  process.on("SIGTERM", () => {
    stopping = true;
  });
  while (!stopping) {
    try {
      const snap = await runIndexerOnce(db);
      console.log(
        `[indexer] scanned=${snap.scanned} credited=${snap.credited} exceptions=${snap.exceptions} duplicates=${snap.duplicates} latestLedger=${snap.latestLedger}`,
      );
    } catch (err) {
      console.error("[indexer] poll failed:", err instanceof Error ? err.message : err);
    }
    iterations += 1;
    if (options.maxIterations !== undefined && iterations >= options.maxIterations) break;
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }
}
