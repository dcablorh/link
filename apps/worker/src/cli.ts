import { loadEnv } from "./env.js";
import { createDb, migrate, seed, provisionCircleWorkspace } from "@sottolink/db";
import {
  runIndexerOnce,
  runIndexerLoop,
  confirmSubmittedRefunds,
  expireOverdueInvoices,
  smokeNetwork,
} from "./indexer.js";
import { deliverPendingWebhooks, drainOutbox } from "./webhooks.js";

loadEnv();

async function main(): Promise<void> {
  const [command = "index"] = process.argv.slice(2);
  if (command === "smoke") {
    await smokeNetwork();
    return;
  }

  const db = await createDb();
  try {
    if (command === "migrate") {
      await migrate(db);
      console.log("migrations applied");
      return;
    }
    await migrate(db);

    if (command === "provision-circle-testnet") {
      if (process.env.CONFIRM_CIRCLE_WORKSPACE_PROVISION !== "yes") throw new Error("Explicit Circle workspace provision confirmation required");
      const input = {
        email: process.env.CIRCLE_WORKSPACE_EMAIL ?? "",
        password: process.env.CIRCLE_WORKSPACE_PASSWORD ?? "",
        contractId: process.env.CIRCLE_ROUTER_CONTRACT_ID ?? "",
        ownerAddress: process.env.CIRCLE_ROUTER_OWNER_ADDRESS ?? "",
        settlementAddress: process.env.CIRCLE_SETTLEMENT_ADDRESS ?? "",
      };
      console.log(JSON.stringify(await provisionCircleWorkspace(db, input)));
      return;
    }
    if (command === "seed") {
      const summary = await seed(db);
      console.log(JSON.stringify(summary, null, 2));
      if (process.env.NODE_ENV === "production") {
        console.warn("WARNING: demo seed ran with NODE_ENV=production; review before continuing.");
      }
      return;
    }
    if (command === "index-once") {
      const snapshot = await runIndexerOnce(db);
      console.log(JSON.stringify(snapshot));
      return;
    }
    if (command === "index") {
      await runIndexerLoop(db);
      return;
    }
    if (command === "webhooks-once") {
      const summary = await deliverPendingWebhooks(db);
      const outbox = await drainOutbox(db);
      console.log(JSON.stringify({ ...summary, outboxProcessed: outbox }));
      return;
    }
    if (command === "confirm-refunds") {
      console.log(JSON.stringify(await confirmSubmittedRefunds(db)));
      return;
    }
    if (command === "expire") {
      console.log(JSON.stringify({ expired: await expireOverdueInvoices(db) }));
      return;
    }
    throw new Error(`Unknown worker command: ${command}`);
  } finally {
    await db.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
