import assert from "node:assert/strict";
import {
  Address, Asset, BASE_FEE, Contract, Keypair, Networks, TransactionBuilder,
  encodeMuxedContractAddress, nativeToScVal, rpc, scValToNative,
} from "@stellar/stellar-sdk";

const server = new rpc.Server("https://soroban-testnet.stellar.org");
const network = await server.getNetwork();
assert.equal(network.passphrase, Networks.TESTNET);
assert.ok(Number(network.protocolVersion) >= 30);

const sacId = Asset.native().contractId(Networks.TESTNET);
const invoiceReference = 4242n;
const destination = encodeMuxedContractAddress(sacId, String(invoiceReference));
let hash = process.argv[2];
if (hash) assert.match(hash, /^[a-f0-9]{64}$/);
if (!hash) {
  const payer = Keypair.random();
  const funded = await fetch(`https://friendbot.stellar.org?addr=${payer.publicKey()}`);
  assert.ok(funded.ok, `Friendbot returned HTTP ${funded.status}`);
  // An existing contract is enough to test routing. The one-stroop deposit stays on Testnet.
  const tx = new TransactionBuilder(await server.getAccount(payer.publicKey()), {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(sacId).call(
      "transfer",
      Address.fromString(payer.publicKey()).toScVal(),
      Address.fromString(destination).toScVal(),
      nativeToScVal(1n, { type: "i128" }),
    ))
    .setTimeout(60)
    .build();

  const simulation = await server.simulateTransaction(tx);
  assert.ok(rpc.Api.isSimulationSuccess(simulation), "SAC transfer simulation failed");
  const prepared = rpc.assembleTransaction(tx, simulation).build();
  prepared.sign(payer);
  hash = Buffer.from(prepared.hash()).toString("hex");
  console.log(JSON.stringify({
    hash, sacId, destination, minResourceFee: simulation.minResourceFee,
    resources: simulation.transactionData.build().resources.toXDR("base64"),
  }));

  const submission = await server.sendTransaction(prepared);
  assert.ok(["PENDING", "DUPLICATE"].includes(submission.status), `Submission returned ${submission.status}`);
}

const result = await server.pollTransaction(hash);
assert.equal(result.status, "SUCCESS");
const events = await server.getEvents({
  startLedger: result.ledger,
  endLedger: result.ledger + 1,
  filters: [{ type: "contract", contractIds: [sacId] }],
  limit: 200,
});
const transfer = events.events.find((event) => event.txHash === hash && scValToNative(event.topic[0]) === "transfer");
assert.ok(transfer, "Finalized SAC transfer event is missing");

assert.equal(Address.fromScVal(transfer.topic[2]).toString(), sacId);
const data = scValToNative(transfer.value);
assert.equal(data.amount, 1n);
assert.equal(data.to_muxed_id, invoiceReference);
console.log(JSON.stringify({
  status: result.status, hash, ledger: result.ledger, eventId: transfer.id,
  ledgerClosedAt: transfer.ledgerClosedAt, reference: String(invoiceReference),
  amountStroops: String(data.amount), feeChargedStroops: result.resultXdr.feeCharged.toString(),
}));
