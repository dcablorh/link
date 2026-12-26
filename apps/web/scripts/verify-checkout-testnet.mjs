import assert from "node:assert/strict";
import {
  Address, Asset, Keypair, Networks, Transaction, TransactionBuilder, rpc, scValToNative,
} from "@stellar/stellar-sdk";

const origin = "http://127.0.0.1:3011";
const server = new rpc.Server("https://soroban-testnet.stellar.org");
assert.equal((await server.getNetwork()).passphrase, Networks.TESTNET);
const payer = Keypair.random();
const fund = await fetch(`https://friendbot.stellar.org?addr=${payer.publicKey()}`);
assert.ok(fund.ok, `Friendbot returned HTTP ${fund.status}`);

async function request(path, { body, headers } = {}) {
  const response = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  assert.ok(response.ok, `${path} HTTP ${response.status}: ${data.error?.message ?? "request failed"}`);
  return { data, response };
}

const { response } = await request("/api/auth/login", {
  body: { email: "owner@sottolink.test", password: "sottolink-demo" },
});
const cookies = response.headers.getSetCookie().map((cookie) => cookie.split(";")[0]);
const csrf = cookies.find((cookie) => cookie.startsWith("sl_csrf="))?.split("=")[1];
assert.ok(csrf);
const { data: checkout } = await request("/api/pos/checkout", {
  headers: { cookie: cookies.join("; "), "x-csrf-token": csrf, origin },
  body: { items: [{ name: "CAP-84 test fixture", quantity: 1, priceMinor: "1" }] },
});
assert.equal(checkout.quote.assetCode, "XLM");
assert.equal(checkout.quote.assetAmountMinor, "1");
const path = `/api/pay/${checkout.invoice.publicToken}`;
const { data: prepared } = await request(`${path}/prepare`, {
  body: { address: payer.publicKey(), quoteId: checkout.quote.id },
});

const tx = TransactionBuilder.fromXDR(prepared.xdr, Networks.TESTNET);
const sacId = Asset.native().contractId(Networks.TESTNET);
assert.ok(tx instanceof Transaction);
assert.equal(tx.source, payer.publicKey());
assert.equal(tx.operations.length, 1);
const operation = tx.operations[0];
assert.equal(operation.type, "invokeHostFunction");
const invocation = operation.func.invokeContract;
assert.equal(Address.fromScAddress(invocation.contractAddress).toString(), sacId);
assert.equal(String(invocation.functionName), "transfer");
assert.equal(Address.fromScVal(invocation.args[0]).toString(), payer.publicKey());
const destination = Address.fromScVal(invocation.args[1]);
assert.equal(destination.type, "muxedContract");
assert.equal(destination.toScAddress().muxedContract.id, BigInt(checkout.invoice.invoiceSeq));
assert.equal(scValToNative(invocation.args[2]), 1n);
assert.ok(Number(tx.fee) <= 100_000);

tx.sign(payer);
const hash = Buffer.from(tx.hash()).toString("hex");
console.log(JSON.stringify({ hash, invoiceReference: checkout.invoice.invoiceSeq, destination: destination.toString() }));
const submitted = await server.sendTransaction(tx);
assert.ok(["PENDING", "DUPLICATE"].includes(submitted.status), `Submission returned ${submitted.status}`);
const result = await server.pollTransaction(hash);
assert.equal(result.status, "SUCCESS");

for (let attempt = 0; attempt < 24; attempt += 1) {
  const { data } = await request(`${path}/status`);
  const receipt = data.receipts.find((receipt) => receipt.txHash === hash);
  if (receipt) {
    assert.equal(data.invoice.status, "paid");
    assert.equal(receipt.amountMinor, "1");
    assert.equal(Number(receipt.ledgerSequence), result.ledger);
    const receiptPage = await fetch(`${origin}/receipt/${receipt.publicToken}`);
    assert.ok(receiptPage.ok);
    assert.ok((await receiptPage.text()).includes(hash));
    console.log(JSON.stringify({
      status: result.status, invoiceStatus: data.invoice.status, hash, ledger: result.ledger,
      feeChargedStroops: result.resultXdr.feeCharged.toString(), receiptAmountStroops: receipt.amountMinor,
    }));
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 5000));
}
throw new Error(`Finalized transaction ${hash} did not produce an invoice receipt before the deadline`);
