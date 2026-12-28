import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Address,
  Asset,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  Horizon,
  xdr,
} from "@stellar/stellar-sdk";
import { encodeMuxedContractAddress, parseRpcEvent } from "@sottolink/stellar";

const RPC_URL = "https://soroban-testnet.stellar.org";
const HORIZON_URL = "https://horizon-testnet.stellar.org";
const PASSPHRASE = Networks.TESTNET;
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(SCRIPT_DIR, "../contracts/sottolink/target/wasm32v1-none/release/sottolink_router.wasm");

const server = new rpc.Server(RPC_URL);
const horizon = new Horizon.Server(HORIZON_URL);

async function friendbot(pub) {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${pub}`);
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Friendbot failed for ${pub}: ${res.status} ${t}`);
  }
}

async function submitClassic(kp, ops) {
  const acc = await horizon.loadAccount(kp.publicKey());
  const tb = new TransactionBuilder(acc, { fee: "10000", networkPassphrase: PASSPHRASE });
  for (const op of ops) tb.addOperation(op);
  const tx = tb.setTimeout(60).build();
  tx.sign(kp);
  return await horizon.submitTransaction(tx);
}

async function submitSoroban(kp, op) {
  const acc = await server.getAccount(kp.publicKey());
  const tx = new TransactionBuilder(acc, { fee: "100000", networkPassphrase: PASSPHRASE })
    .addOperation(op)
    .setTimeout(60)
    .build();
  const prepared = await server.prepareTransaction(tx);
  prepared.sign(kp);
  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(`sendTransaction error: ${JSON.stringify(sent.errorResult)}`);
  }
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const got = await server.getTransaction(sent.hash);
    if (got.status === "SUCCESS") return { hash: sent.hash, got };
    if (got.status === "FAILED") {
      throw new Error(`tx failed ${sent.hash}: ${JSON.stringify(got.resultXdr)}`);
    }
  }
  throw new Error(`tx timeout ${sent.hash}`);
}

function stellarCli(args) {
  return execFileSync("stellar", args, {
    encoding: "utf8",
    env: { ...process.env, PATH: `${process.env.HOME}/.cargo/bin:${process.env.PATH}` },
  }).trim();
}

async function main() {
  const owner = Keypair.random();
  const settlement = Keypair.random();
  const issuer = Keypair.random();
  const customer = Keypair.random();

  console.log("Funding 4 ephemeral Testnet accounts via Friendbot...");
  await Promise.all([
    friendbot(owner.publicKey()),
    friendbot(settlement.publicKey()),
    friendbot(issuer.publicKey()),
    friendbot(customer.publicKey()),
  ]);

  const asset = new Asset("USDC", issuer.publicKey());
  const sacId = asset.contractId(PASSPHRASE);
  console.log("Disclosed Testnet Asset: USDC /", issuer.publicKey());
  console.log("Expected SAC ID:", sacId);

  // Establish trustlines for owner, settlement, customer and fund customer with 500 test USDC
  await Promise.all([
    submitClassic(owner, [Operation.changeTrust({ asset })]),
    submitClassic(settlement, [Operation.changeTrust({ asset })]),
    submitClassic(customer, [Operation.changeTrust({ asset })]),
  ]);
  const mintTx = await submitClassic(issuer, [
    Operation.payment({ destination: customer.publicKey(), asset, amount: "500.0000000" }),
  ]);
  console.log("Minted 500 test USDC to customer, tx:", mintTx.hash);

  // Deploy SAC for the test USDC asset
  const sacDeployOut = stellarCli([
    "contract", "asset", "deploy",
    "--asset", `USDC:${issuer.publicKey()}`,
    "--source-account", issuer.secret(),
    "--network", "testnet",
  ]);
  console.log("SAC deployed:", sacDeployOut);

  // Deploy SottoLinkRouter contract
  const contractId = stellarCli([
    "contract", "deploy",
    "--wasm", WASM_PATH,
    "--source-account", owner.secret(),
    "--network", "testnet",
  ]);
  console.log("SottoLinkRouter deployed:", contractId);

  // Initialize contract
  const initRes = await submitSoroban(
    owner,
    Operation.invokeContractFunction({
      contract: contractId,
      function: "init",
      args: [
        Address.fromString(owner.publicKey()).toScVal(),
        Address.fromString(settlement.publicKey()).toScVal(),
        Address.fromString(sacId).toScVal(),
      ],
    }),
  );
  console.log("init tx:", initRes.hash, "ledger:", initRes.got.ledger);

  // CAP-84 W... payment spike: transfer 10.0000000 test USDC directly to W(contractId, 1n)
  const wAddr1 = encodeMuxedContractAddress(contractId, 1n);
  console.log("CAP-84 W address (invoice #1):", wAddr1);

  const wPayRes = await submitSoroban(
    customer,
    Operation.invokeContractFunction({
      contract: sacId,
      function: "transfer",
      args: [
        Address.fromString(customer.publicKey()).toScVal(),
        Address.fromString(wAddr1).toScVal(),
        nativeToScVal(100_000_000n, { type: "i128" }),
      ],
    }),
  );
  console.log("CAP-84 W... SAC transfer tx:", wPayRes.hash, "ledger:", wPayRes.got.ledger);

  // Fetch events from Soroban RPC for that ledger and inspect
  const evResp = await server.getEvents({
    startLedger: wPayRes.got.ledger,
    filters: [{ type: "contract", contractIds: [sacId] }],
  });
  const matching = evResp.events.filter((e) => e.txHash === wPayRes.hash);
  console.log("SAC events for CAP-84 W transfer:", matching.length);
  const parsedEvents = [];
  for (const ev of matching) {
    const rawTopics = ev.topic.map((t) => t.toXDR("base64"));
    const parsed = parseRpcEvent(
      {
        txHash: ev.txHash,
        ledger: ev.ledger,
        ledgerClosedAt: ev.ledgerClosedAt,
        topic: ev.topic,
        value: ev.value,
      },
      { kind: "credit", code: "USDC", issuer: issuer.publicKey() },
      "testnet",
    );
    parsedEvents.push({
      topicsCount: ev.topic.length,
      topicTypes: ev.topic.map((t) => typeof t.switch === "function" ? t.switch().name : typeof t),
      valueType: typeof ev.value.switch === "function" ? ev.value.switch().name : typeof ev.value,
      parsed,
    });
  }
  console.log("Decoded CAP-84 event check:", JSON.stringify(parsedEvents, (_, v) => typeof v === "bigint" ? v.toString() : v, 2));

  // Register invoice #2, pay_invoice, refund partial, and sweep
  const regRes = await submitSoroban(
    owner,
    Operation.invokeContractFunction({
      contract: contractId,
      function: "register_invoice",
      args: [
        nativeToScVal(2n, { type: "u64" }),
        nativeToScVal(250_000_000n, { type: "i128" }),
        nativeToScVal(wPayRes.got.ledger + 10000, { type: "u32" }),
      ],
    }),
  );
  console.log("register_invoice(#2) tx:", regRes.hash, "ledger:", regRes.got.ledger);

  const pay2Res = await submitSoroban(
    customer,
    Operation.invokeContractFunction({
      contract: contractId,
      function: "pay_invoice",
      args: [
        Address.fromString(customer.publicKey()).toScVal(),
        nativeToScVal(2n, { type: "u64" }),
        nativeToScVal(250_000_000n, { type: "i128" }),
      ],
    }),
  );
  console.log("pay_invoice(#2) tx:", pay2Res.hash, "ledger:", pay2Res.got.ledger);

  const refundRes = await submitSoroban(
    owner,
    Operation.invokeContractFunction({
      contract: contractId,
      function: "refund",
      args: [
        Address.fromString(customer.publicKey()).toScVal(),
        nativeToScVal(2n, { type: "u64" }),
        nativeToScVal(50_000_000n, { type: "i128" }),
      ],
    }),
  );
  console.log("refund(#2, 5 USDC) tx:", refundRes.hash, "ledger:", refundRes.got.ledger);

  const sweepRes = await submitSoroban(
    owner,
    Operation.invokeContractFunction({
      contract: contractId,
      function: "sweep",
      args: [nativeToScVal(200_000_000n, { type: "i128" })],
    }),
  );
  console.log("sweep(20 USDC) tx:", sweepRes.hash, "ledger:", sweepRes.got.ledger);

  // Verify refund error-order fix on live Testnet:
  // After sweeping 20 USDC, contract balance is 10 USDC and invoice #2 has 25 USDC received / 5 USDC refunded.
  // Requesting a 21 USDC refund triggers both RefundExceedsReceived (#7) and InsufficientBalance (#6);
  // the contract must return Error(Contract, #7) first.
  const ownerAccForSim = await server.getAccount(owner.publicKey());
  const overRefundTx = new TransactionBuilder(ownerAccForSim, { fee: "100000", networkPassphrase: PASSPHRASE })
    .addOperation(
      Operation.invokeContractFunction({
        contract: contractId,
        function: "refund",
        args: [
          Address.fromString(customer.publicKey()).toScVal(),
          nativeToScVal(2n, { type: "u64" }),
          nativeToScVal(210_000_000n, { type: "i128" }),
        ],
      }),
    )
    .setTimeout(60)
    .build();
  const overRefundSim = await server.simulateTransaction(overRefundTx);
  const overRefundError = "error" in overRefundSim ? String(overRefundSim.error) : "";
  if (!overRefundError.includes("Error(Contract, #7)")) {
    throw new Error(`Expected Error(Contract, #7) RefundExceedsReceived, got: ${overRefundError || "success"}`);
  }
  console.log("Over-refund error-order check passed on Testnet:", overRefundError.split("\n")[0]);

  const summary = {
    network: "testnet",
    passphrase: PASSPHRASE,
    contractId,
    sacId,
    assetCode: "USDC",
    assetIssuer: issuer.publicKey(),
    ownerAddress: owner.publicKey(),
    settlementAddress: settlement.publicKey(),
    customerAddress: customer.publicKey(),
    wAddressInvoice1: wAddr1,
    txs: {
      mint: mintTx.hash,
      init: { hash: initRes.hash, ledger: initRes.got.ledger },
      cap84WTransfer: { hash: wPayRes.hash, ledger: wPayRes.got.ledger },
      registerInvoice2: { hash: regRes.hash, ledger: regRes.got.ledger },
      payInvoice2: { hash: pay2Res.hash, ledger: pay2Res.got.ledger },
      refundInvoice2: { hash: refundRes.hash, ledger: refundRes.got.ledger },
      sweep: { hash: sweepRes.hash, ledger: sweepRes.got.ledger },
    },
    overRefundErrorOrderCheck: { expected: "Error(Contract, #7)", passed: true, rawError: overRefundError.split("\n")[0] },
    parsedEvents,
  };
  fs.writeFileSync("/tmp/sottolink-testnet-result.json", JSON.stringify(summary, (_, v) => typeof v === "bigint" ? v.toString() : v, 2));
  console.log("Saved public summary to /tmp/sottolink-testnet-result.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
