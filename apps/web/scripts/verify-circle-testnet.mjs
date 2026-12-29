import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Address, Asset, BASE_FEE, Contract, Keypair, Networks, TransactionBuilder, Transaction, StrKey, rpc, nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
// Explicitly opt in: this test commits real (valueless) Stellar Testnet payments
// from a dedicated funded QA wallet, only through an isolated local app database.
if (process.env.CIRCLE_RUN_ACTUAL_TESTNET_QA !== "yes") throw Error("Explicit Testnet QA opt-in required");
const origin=process.env.CIRCLE_QA_ORIGIN ?? "http://127.0.0.1:3000";
const url=new URL(origin);
assert.ok(["127.0.0.1","localhost","[::1]"].includes(url.hostname) && url.protocol==="http:","Use an isolated local application only");
const required=(name)=>{const value=process.env[name];assert.ok(value, "Missing "+name);return value;};
const wallet=Keypair.fromSecret(readFileSync(required("CIRCLE_QA_PAYER_SECRET_FILE"),"utf8").trim());
const config=JSON.parse(readFileSync(required("CIRCLE_QA_ROUTER_CONFIG_FILE"),"utf8"));
const pass=readFileSync(required("CIRCLE_QA_WORKSPACE_PASSWORD_FILE"),"utf8").trim();
const issuer="GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const sac=new Asset("USDC",issuer).contractId(Networks.TESTNET);
assert.equal(sac,config.sac);
const rpcServer=new rpc.Server("https://soroban-testnet.stellar.org");
assert.equal((await rpcServer.getNetwork()).passphrase, Networks.TESTNET);
async function request(path, {body, headers, allowError=false}={}){
  const r=await fetch(origin+path,{method:body!==undefined?"POST":"GET",headers:{"content-type":"application/json",...headers},body:body!==undefined?JSON.stringify(body):undefined});
  const data=await r.json();
  if(!allowError)assert.ok(r.ok,path+" HTTP "+r.status+" "+(data.error?.code??""));
  return {data,r};
}
const auth=await request("/api/auth/login",{body:{email:required("CIRCLE_WORKSPACE_EMAIL"),password:pass}});
const cookies=auth.r.headers.getSetCookie().map(s=>s.split(";")[0]);
const csrf=cookies.find(s=>s.startsWith("sl_csrf="))?.split("=")[1];
assert.ok(csrf); const headers={cookie:cookies.join("; "),"x-csrf-token":csrf,origin};
const newCheckout=async (name,priceMinor)=>{
  const {data}=await request("/api/pos/checkout",{body:{items:[{name,priceMinor,quantity:1}]},headers});
  assert.equal(data.invoice.contractId,config.contractId);
  assert.equal(data.invoice.assetIssuer,issuer);
  return data;
};
const route=checkout=>"/api/pay/"+checkout.invoice.publicToken;
const signAndSubmit=async (tx,checkout,amount)=>{
  assert.ok(tx instanceof Transaction);assert.equal(tx.source,wallet.publicKey());assert.equal(tx.operations.length,1);
  const invocation=tx.operations[0].func.invokeContract;
  assert.equal(Address.fromScAddress(invocation.contractAddress).toString(),sac);
  assert.equal(String(invocation.functionName),"transfer");
  assert.equal(Address.fromScVal(invocation.args[0]).toString(),wallet.publicKey());
  const to=Address.fromScVal(invocation.args[1]);assert.equal(to.type,"muxedContract");
  assert.equal(to.toScAddress().muxedContract.id,BigInt(checkout.invoice.invoiceSeq));
  assert.equal(StrKey.encodeContract(to.toScAddress().muxedContract.contractId.value),config.contractId); const expectedW=checkout.invoice.wAddress??to.toString();
  assert.equal(to.toString(),expectedW);
  assert.equal(scValToNative(invocation.args[2]),amount);
  assert.ok(Number(tx.fee)<=5000000);
  tx.sign(wallet); const result=await rpcServer.sendTransaction(tx);assert.ok(["PENDING","DUPLICATE"].includes(result.status));
  const finalized=await rpcServer.pollTransaction(result.hash);assert.equal(finalized.status,"SUCCESS");
  console.log(JSON.stringify({scenario:checkout.invoice.invoiceSeq,amountMinor:amount.toString(),txHash:result.hash,ledger:finalized.ledger}));
  return {hash:result.hash,ledger:finalized.ledger};
};
async function prepareAndPay(checkout,quote){
  const {data}=await request(route(checkout)+"/prepare",{body:{address:wallet.publicKey(),quoteId:quote.id}});
  const tx=TransactionBuilder.fromXDR(data.xdr,Networks.TESTNET);
  return signAndSubmit(tx,checkout,BigInt(quote.assetAmountMinor));
}
async function status(checkout,hash,expected){
 for(let i=0;i<16;i++){
  const {data}=await request(route(checkout)+"/status");
  const receipt=data.receipts.find(x=>x.txHash===hash);
  if(receipt){assert.equal(data.invoice.status,expected);const page=await fetch(origin+"/receipt/"+receipt.publicToken);assert.ok(page.ok);assert.ok((await page.text()).includes(hash));return {status:data.invoice.status,receivedMinor:data.invoice.receivedMinor,receipts:data.receipts.length,receipt};}
  await new Promise(r=>setTimeout(r,3000));
 }
 throw Error("Finalized transaction not reconciled within budget: "+hash);
}
// 1. Exact purchase against independently prepared signed XDR, verified receipt.
const exact=await newCheckout("CIRCLE QA exact 1 GHS","100");
assert.equal(exact.quote.assetAmountMinor,"850000");
const exactTx=await prepareAndPay(exact,exact.quote);
const paid=await status(exact,exactTx.hash,"paid");
console.log(JSON.stringify({scenario:"exact",...paid}));
const replay=await request(route(exact)+"/status");
assert.equal(replay.data.receipts.length,1);
console.log(JSON.stringify({scenario:"duplicate status/indexer idempotence",receipts:replay.data.receipts.length}));
const blocked=await request(route(exact)+"/prepare",{body:{address:wallet.publicKey(),quoteId:exact.quote.id},allowError:true});
assert.equal(blocked.r.status,409);console.log("Paid invoice refuses new prepare",blocked.data.error.code);
// 2. Deliberate partial payment to exact own CAP-84 router, then customer-consented refresh.
const partial=await newCheckout("CIRCLE QA partial 2 GHS","200");
assert.equal(partial.quote.assetAmountMinor,"1700000");
const preparedPartial=await request(route(partial)+"/prepare",{body:{address:wallet.publicKey(),quoteId:partial.quote.id}});
const fullTx=TransactionBuilder.fromXDR(preparedPartial.data.xdr,Networks.TESTNET);
const destination=Address.fromScVal(fullTx.operations[0].func.invokeContract.args[1]);
const amount=850000n;
const tx0=new TransactionBuilder(await rpcServer.getAccount(wallet.publicKey()),{fee:BASE_FEE,networkPassphrase:Networks.TESTNET}).addOperation(new Contract(sac).call("transfer",Address.fromString(wallet.publicKey()).toScVal(),destination.toScVal(),nativeToScVal(amount,{type:"i128"}))).setTimeout(60).build();
const partialTx=await signAndSubmit(await rpcServer.prepareTransaction(tx0),partial,amount);
console.log(JSON.stringify({scenario:"partial",...await status(partial,partialTx.hash,"partially_paid")}));
const refresh=await request(route(partial)+"/quote",{body:{consentToRefresh:true}});
assert.equal(refresh.data.quote.assetAmountMinor,"850000");
const restTx=await prepareAndPay(partial,refresh.data.quote);
const completed=await status(partial,restTx.hash,"paid"); assert.equal(completed.receipts,2);
console.log(JSON.stringify({scenario:"partial completion refresh",...completed}));
// 3. Customer has quote, merchant cancels before any funds move.
const cancelled=await newCheckout("CIRCLE QA cancelled 1 GHS","100");
await request("/api/invoices/"+cancelled.invoice.id+"/cancel",{body:{},headers});
const denied=await request(route(cancelled)+"/prepare",{body:{address:wallet.publicKey(),quoteId:cancelled.quote.id},allowError:true});
assert.equal(denied.r.status,409);
const cancelledState=await request(route(cancelled)+"/status");
assert.equal(cancelledState.data.invoice.status,"cancelled"); assert.equal(cancelledState.data.receipts.length,0);
console.log(JSON.stringify({scenario:"cancelled quote blocked",status:cancelledState.data.invoice.status,code:denied.data.error.code,receipts:0}));
