import { describe, expect, it } from "vitest";
import { Keypair, Networks, StrKey } from "@stellar/stellar-sdk";
import { randomBytes } from "node:crypto";
import { CIRCLE_TESTNET_USDC, CIRCLE_TESTNET_USDC_ISSUER, CIRCLE_TESTNET_USDC_SAC, sacContractId } from "@sottolink/stellar";
import type { Actor, VerifiedPaymentEvent } from "@sottolink/domain";
import { createDb, migrate, seed, provisionCircleWorkspace, getStore, createInvoiceDraft, publishInvoice,
  createQuoteForInvoice, processVerifiedPayment, getDailyReport, getInvoiceById, listReceiptsForInvoice,
  listIndexerRoutes, indexerRouteId, getIndexerState, setIndexerState, requestRefund, updateStoreSettlement,
  createSession, getSessionInfo, listPayments, listExceptions, circleNewInvoiceBlocked, circleWorkspaceAvailable } from "../src/index.js";

describe("isolated official Circle Testnet workspace", () => {
  it("preserves existing routes, separates exact assets and reports, and rejects cross-asset refunds", async () => {
    const originalEnv = { ...process.env };
    const db = await createDb({ pgliteDir: "memory://" });
    try {
      const legacyAsset = { kind: "credit" as const, code: "USDC", issuer: Keypair.random().publicKey() };
      const legacyRouter = StrKey.encodeContract(randomBytes(32));
      const circleRouter = StrKey.encodeContract(randomBytes(32));
      process.env.NEXT_PUBLIC_STELLAR_NETWORK = "testnet";
      process.env.SETTLEMENT_ASSET_KIND = "credit";
      process.env.SETTLEMENT_ASSET_CODE = "USDC";
      process.env.SETTLEMENT_ASSET_ISSUER = legacyAsset.issuer;
      process.env.NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID = legacyRouter;
      delete process.env.SETTLEMENT_ASSET_CONTRACT_ID;
      await migrate(db);
      const legacy = await seed(db);
      const oldActor: Actor = { userId: "usr_owner", merchantId: legacy.merchantId, storeId: legacy.storeId, role: "owner" };
      const makeInvoice = async (actor: Actor, unitPriceMinor: string) => {
        const i = await createInvoiceDraft(db, actor, { storeId: actor.storeId!, localCurrency: "GHS", discountMinor: "0", taxRateBps: 0,
          lines: [{ description: "QA invoice", quantity: 1, unitPriceMinor, discountMinor: "0" }] });
        await publishInvoice(db, actor, i.id);
        const { quote } = await createQuoteForInvoice(db, { invoiceId:i.id });
        return { ...i, expected: quote.assetAmountMinor };
      };
      expect(await circleWorkspaceAvailable(db)).toBe(false);
      process.env.CIRCLE_REQUIRE_NEW_INVOICES = "true";
      expect(await circleNewInvoiceBlocked(db, legacy.storeId)).toBe(false);
      const oldInvoice = await makeInvoice(oldActor, "100");
      const input = { email: "circle-qa@example.invalid", password: "isolated-qa-password-long", contractId: circleRouter,
        ownerAddress: Keypair.random().publicKey(), settlementAddress: Keypair.random().publicKey() };
      await expect(provisionCircleWorkspace(db, input, async () => { throw new Error("router unverified"); })).rejects.toThrow("router unverified");
      expect(await circleWorkspaceAvailable(db)).toBe(false);
      const circle = await provisionCircleWorkspace(db, input, async () => ({ latestLedger: 1000 }));
      await expect(provisionCircleWorkspace(db, input, async () => ({ latestLedger: 1001 }))).rejects.toThrow(/refusing to overwrite/);
      expect(await circleWorkspaceAvailable(db)).toBe(true);
      expect((await getStore(db, legacy.storeId)).asset).toEqual(legacyAsset);
      expect((await getStore(db, circle.storeId)).asset).toEqual(CIRCLE_TESTNET_USDC);
      const login = await createSession(db, circle.userId);
      const session = await getSessionInfo(db, login.token);
      expect(session?.storeId).toBe(circle.storeId);
      expect(await circleNewInvoiceBlocked(db, legacy.storeId)).toBe(true);
      expect(await circleNewInvoiceBlocked(db, circle.storeId)).toBe(false);
      await expect(makeInvoice(oldActor, "100")).rejects.toMatchObject({code:"FORBIDDEN"});
      const circleActor: Actor = { userId: circle.userId, merchantId: circle.merchantId, storeId: circle.storeId, role: "owner" };
      const circleInvoice = await makeInvoice(circleActor, "200");
      expect(circleInvoice.asset.issuer).toBe(CIRCLE_TESTNET_USDC_ISSUER);
      expect(circleInvoice.contractId).toBe(circleRouter);
      expect((await getInvoiceById(db, oldActor, oldInvoice.id)).asset).toEqual(legacyAsset);
      expect(await listIndexerRoutes(db)).toHaveLength(2);
      const oldRouteId = indexerRouteId("testnet", legacyRouter, sacContractId(legacyAsset, Networks.TESTNET));
      const newRouteId = indexerRouteId("testnet", circleRouter, CIRCLE_TESTNET_USDC_SAC);
      expect(oldRouteId).not.toBe(newRouteId);
      expect(await getIndexerState(db,newRouteId)).toEqual({ cursor:null,lastLedger:999 });
      await setIndexerState(db,{id: oldRouteId, cursor:"legacy cursor",lastLedger:2000});
      expect(await getIndexerState(db,newRouteId)).toEqual({ cursor:null,lastLedger:999 });
      const event = (seq: bigint, asset: VerifiedPaymentEvent["asset"], contractId: string, amountMinor: bigint, txHash: string): VerifiedPaymentEvent => ({
        network:"testnet", txHash, eventIndex:0, ledgerSequence:1001, ledgerCloseTimeMs:BigInt(Date.now()),
        asset, from:Keypair.random().publicKey(), destination:{kind:"muxed_contract",contractId,invoiceId:seq},amountMinor, successful:true,reference:null
      });
      const oldEvent = event(oldInvoice.invoiceSeq,legacyAsset,legacyRouter,oldInvoice.expected,"legacy-qa");
      await processVerifiedPayment(db,oldEvent,{network:"testnet",contractId:legacyRouter});
      const wrong = event(circleInvoice.invoiceSeq,legacyAsset,circleRouter,1n,"wrong-issuer-fixture");
      const wrongResult = await processVerifiedPayment(db,wrong,{network:"testnet",contractId:circleRouter});
      expect(wrongResult.decision.kind).toBe("exception");
      expect((await getInvoiceById(db,circleActor,circleInvoice.id)).receivedMinor).toBe(0n);
      const crossRoute = event(oldInvoice.invoiceSeq,CIRCLE_TESTNET_USDC,circleRouter,1n,"foreign-reference-fixture");
      const crossRouteResult = await processVerifiedPayment(db,crossRoute,{network:"testnet",contractId:circleRouter});
      expect(crossRouteResult.decision).toMatchObject({kind:"exception",reason:"unknown_reference"});
      expect((await listPayments(db,oldActor)).some(p=>p.txHash==="foreign-reference-fixture")).toBe(false);
      expect((await listExceptions(db,circleActor)).some(e=>e.txHash==="foreign-reference-fixture")).toBe(true);
      const partial = event(circleInvoice.invoiceSeq,CIRCLE_TESTNET_USDC,circleRouter,circleInvoice.expected/2n,"circle-partial");
      await processVerifiedPayment(db,partial,{network:"testnet",contractId:circleRouter});
      expect((await getInvoiceById(db,circleActor,circleInvoice.id)).status).toBe("partially_paid");
      expect((await processVerifiedPayment(db,partial,{network:"testnet",contractId:circleRouter})).duplicate).toBe(true);
      const final = event(circleInvoice.invoiceSeq,CIRCLE_TESTNET_USDC,circleRouter,circleInvoice.expected-partial.amountMinor,"circle-final");
      const finalized = await processVerifiedPayment(db,final,{network:"testnet",contractId:circleRouter});
      expect((await getInvoiceById(db,circleActor,circleInvoice.id)).status).toBe("paid");
      expect((await listReceiptsForInvoice(db,oldInvoice.id))[0]?.assetLabel).toContain(legacyAsset.issuer);
      const receipts = await listReceiptsForInvoice(db,circleInvoice.id);
      expect(receipts).toHaveLength(2);
      expect(receipts.every(r => r.assetLabel.includes(CIRCLE_TESTNET_USDC_ISSUER))).toBe(true);
      const time = { fromMs:Date.now()-60000, toMs:Date.now()+60000 };
      expect((await getDailyReport(db,oldActor,time)).totals.settledAssetMinor).toBe(oldInvoice.expected.toString());
      const circleReport = await getDailyReport(db,circleActor,time);
      expect(circleReport.assetKey).toContain(CIRCLE_TESTNET_USDC_ISSUER);
      expect(circleReport.totals.settledAssetMinor).toBe(circleInvoice.expected.toString());
      await expect(getInvoiceById(db,oldActor,circleInvoice.id)).rejects.toMatchObject({code:"FORBIDDEN"});
      await expect(requestRefund(db,circleActor,{invoiceId:circleInvoice.id,ledgerEventId:finalized.ledgerEventId!,amountMinor:1n,destination:input.ownerAddress,assetCode:"USDC",assetIssuer:legacyAsset.issuer,reason:"wrong issuer"})).rejects.toMatchObject({code:"VALIDATION_ERROR"});
      await expect(updateStoreSettlement(db,circleActor,{settlementAddress:input.settlementAddress,contractId:legacyRouter})).rejects.toMatchObject({code:"FORBIDDEN"});
      await db.query("delete from memberships where store_id=$1", [circle.storeId]);
      expect(await circleWorkspaceAvailable(db)).toBe(false);
    } finally {
      await db.close();
      for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key];
      Object.assign(process.env,originalEnv);
    }
  });
});
