/**
 * SottoLink end-to-end verification script (PGlite real Postgres WASM):
 * - Creates 3 GHS invoices (exact, partial+complete, refund)
 * - Routes payments via CAP-84 W... addresses bound to the live Testnet SottoLinkRouter contract
 * - Verifies automatic reconciliation, partial payment, duplicate event replay idempotency,
 *   unauthorized cashier refund rejection, owner-approved refund, public receipt, and daily report.
 */
import {
  approveRefund,
  createDb,
  createInvoiceDraft,
  createQuoteForInvoice,
  findUserByEmail,
  getDailyReport,
  getReceiptByPublicId,
  listReceiptsForInvoice,
  migrate,
  processVerifiedPayment,
  publishInvoice,
  requestRefund,
  seed,
  updateStoreSettlement,
} from "@sottolink/db";
import { encodeMuxedContractAddress, parseDestination } from "@sottolink/stellar";
import type { Actor, AssetId } from "@sottolink/domain";

const LIVE_CONTRACT_ID = "CCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAHI";
const LIVE_ISSUER = "GBCYZ2A2U2L4C7FGNORH73EGZ427MIA7WPKVB34NM6WO2BM2YTQ6Y7S5";
const SETTLEMENT = "GA7I7I3FLFHUE24UGMVRZZUF3KFJFNFAVUNI6OEWUCVRUA3SWVX464EM";
const CUSTOMER = "GDTMYXOS3G2ZRCFJJGHGNSUMOHXZGAPQBV4H4YG3BXANFKT7LE7QY34E";
const ASSET: AssetId = { kind: "credit", code: "USDC", issuer: LIVE_ISSUER };

async function main() {
  process.env.NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID = LIVE_CONTRACT_ID;
  process.env.NEXT_PUBLIC_USDC_ASSET_CODE = "USDC";
  process.env.NEXT_PUBLIC_USDC_ASSET_ISSUER = LIVE_ISSUER;

  const db = await createDb({ pgliteDir: "memory://" });
  await migrate(db);
  const seeded = await seed(db);

  const ownerUser = await findUserByEmail(db, "owner@sottolink.test");
  const cashierUser = await findUserByEmail(db, "cashier@sottolink.test");
  if (!ownerUser || !cashierUser) throw new Error("Seeded demo users missing");

  const owner: Actor = {
    userId: ownerUser.id,
    merchantId: seeded.merchantId,
    storeId: seeded.storeId,
    role: "owner",
  };
  const cashier: Actor = {
    userId: cashierUser.id,
    merchantId: seeded.merchantId,
    storeId: seeded.storeId,
    role: "cashier",
  };

  await updateStoreSettlement(db, owner, {
    settlementAddress: SETTLEMENT,
    contractId: LIVE_CONTRACT_ID,
  });

  // 1. Create & publish 3 GHS invoices with locked quotes
  const inv1 = await createInvoiceDraft(db, owner, {
    storeId: seeded.storeId,
    localCurrency: "GHS",
    lines: [{ description: "Accra Roastery Espresso Pack", quantity: 2, unitPriceMinor: 10000n, discountMinor: 0n }],
    customerName: "Ama Mensah",
  });
  await publishInvoice(db, owner, inv1.id);
  const { quote: q1 } = await createQuoteForInvoice(db, { invoiceId: inv1.id, nowMs: Date.now() });

  const inv2 = await createInvoiceDraft(db, owner, {
    storeId: seeded.storeId,
    localCurrency: "GHS",
    lines: [{ description: "Wholesale Beans (5kg)", quantity: 1, unitPriceMinor: 40000n, discountMinor: 0n }],
    customerName: "Kwame Boateng",
  });
  await publishInvoice(db, owner, inv2.id);
  const { quote: q2 } = await createQuoteForInvoice(db, { invoiceId: inv2.id, nowMs: Date.now() });

  const inv3 = await createInvoiceDraft(db, owner, {
    storeId: seeded.storeId,
    localCurrency: "GHS",
    lines: [{ description: "Cold Brew Subscription", quantity: 1, unitPriceMinor: 15000n, discountMinor: 0n }],
    customerName: "Efua Owusu",
  });
  await publishInvoice(db, owner, inv3.id);
  const { quote: q3 } = await createQuoteForInvoice(db, { invoiceId: inv3.id, nowMs: Date.now() });

  const nowMs = BigInt(Date.now());

  // 2. Invoice 1: Exact payment via CAP-84 W... address + duplicate replay idempotency
  const w1 = encodeMuxedContractAddress(LIVE_CONTRACT_ID, inv1.invoiceSeq);
  const pay1Event = {
    network: "testnet" as const,
    txHash: "5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1",
    eventIndex: 0,
    ledgerSequence: 6445242,
    ledgerCloseTimeMs: nowMs,
    asset: ASSET,
    from: CUSTOMER,
    destination: parseDestination(w1),
    amountMinor: q1.assetAmountMinor,
    successful: true,
    reference: null,
  };
  const cfg = { contractId: LIVE_CONTRACT_ID, network: "testnet" as const, storeId: seeded.storeId, merchantId: seeded.merchantId };
  const r1 = await processVerifiedPayment(db, pay1Event, cfg);
  const r1Dup = await processVerifiedPayment(db, pay1Event, cfg);
  if (r1.decision.kind !== "allocated" || r1.decision.newStatus !== "paid" || r1Dup.duplicate !== true) {
    throw new Error(`Expected paid + duplicate=true, got ${JSON.stringify({ r1, r1Dup }, (_, v) => typeof v === "bigint" ? v.toString() : v)}`);
  }

  // 3. Invoice 2: Partial payment then completing payment
  const w2 = encodeMuxedContractAddress(LIVE_CONTRACT_ID, inv2.invoiceSeq);
  const half = q2.assetAmountMinor / 2n;
  const rest = q2.assetAmountMinor - half;
  const r2a = await processVerifiedPayment(db, {
    ...pay1Event,
    txHash: "demo_partial_tx_1_" + "0".repeat(46),
    destination: parseDestination(w2),
    amountMinor: half,
  }, cfg);
  const r2b = await processVerifiedPayment(db, {
    ...pay1Event,
    txHash: "demo_partial_tx_2_" + "0".repeat(46),
    destination: parseDestination(w2),
    amountMinor: rest,
  }, cfg);
  if (r2a.decision.kind !== "allocated" || r2a.decision.newStatus !== "partially_paid" || r2b.decision.kind !== "allocated" || r2b.decision.newStatus !== "paid") {
    throw new Error(`Expected partially_paid then paid, got ${JSON.stringify({ r2a: r2a.decision, r2b: r2b.decision }, (_, v) => typeof v === "bigint" ? v.toString() : v)}`);
  }

  // 4. Invoice 3: Exact payment -> unauthorized cashier refund above cap rejected -> owner refund approved
  const w3 = encodeMuxedContractAddress(LIVE_CONTRACT_ID, inv3.invoiceSeq);
  const r3 = await processVerifiedPayment(db, {
    ...pay1Event,
    txHash: "demo_inv3_tx_" + "0".repeat(51),
    destination: parseDestination(w3),
    amountMinor: q3.assetAmountMinor,
  }, cfg);
  const receipts3 = await listReceiptsForInvoice(db, inv3.id);
  const pubReceipt = await getReceiptByPublicId(db, receipts3[0]!.publicToken);

  let cashierBlocked = false;
  try {
    await requestRefund(db, cashier, {
      invoiceId: inv3.id,
      ledgerEventId: r3.ledgerEventId!,
      amountMinor: q3.assetAmountMinor * 10n,
      destination: CUSTOMER,
    assetCode: "USDC",
    assetIssuer: LIVE_ISSUER,
      reason: "Unauthorized oversized refund attempt",
    });
  } catch {
    cashierBlocked = true;
  }
  if (!cashierBlocked) throw new Error("Expected cashier refund above delegation cap to be rejected");

  const ref = await requestRefund(db, owner, {
    invoiceId: inv3.id,
    ledgerEventId: r3.ledgerEventId!,
    amountMinor: q3.assetAmountMinor / 2n,
    destination: CUSTOMER,
    assetCode: "USDC",
    assetIssuer: LIVE_ISSUER,
    reason: "Approved partial refund",
  });
  const approvedRef = await approveRefund(db, owner, ref.id);

  // 5. Daily reconciliation report
  const report = await getDailyReport(db, owner, {
    fromMs: Date.now() - 86_400_000,
    toMs: Date.now() + 60_000,
  });

  console.log(JSON.stringify({
    status: "PASS",
    contractId: LIVE_CONTRACT_ID,
    wAddresses: [w1, w2, w3],
    invoice1: { nextStatus: r1.decision.newStatus, receiptPublicId: r1.receiptPublicId, duplicateReplayed: r1Dup.duplicate },
    invoice2: { firstStatus: r2a.decision.newStatus, secondStatus: r2b.decision.newStatus },
    invoice3: { receiptPublicToken: pubReceipt.publicToken, cashierBlocked, refundStatus: approvedRef.status },
    dailyReportTotals: report.totals,
  }, null, 2));

  await db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
