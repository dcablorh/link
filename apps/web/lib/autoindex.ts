import "server-only";
import { runIndexerOnce, type Db } from "@sottolink/db";

let lastRun = 0;
let running = false;

/**
 * In local PGlite mode the worker process cannot share the database file, so the
 * web process nudges the indexer on checkout status polls. Postgres deployments
 * should run the dedicated worker instead (set WEB_AUTO_INDEX=false).
 */
export async function maybeRunIndexer(db: Db): Promise<void> {
  const enabled = !process.env.DATABASE_URL || process.env.WEB_AUTO_INDEX === "true";
  if (!enabled || running) return;
  if (Date.now() - lastRun < 4000) return;
  if (!process.env.NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID) return;
  running = true;
  lastRun = Date.now();
  try {
    await runIndexerOnce(db, { limit: 50 });
  } catch (err) {
    console.warn("[autoindex] skipped:", err instanceof Error ? err.message : err);
  } finally {
    running = false;
  }
}
