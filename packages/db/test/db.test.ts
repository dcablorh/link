import { beforeAll, describe, expect, it } from "vitest";
import { Keypair } from "@stellar/stellar-sdk";
import { createHmac } from "node:crypto";
import {
  type Actor,
  type VerifiedPaymentEvent,
  DomainError,
} from "@sottolink/domain";
import {
  createDb,
  migrate,
  seed,
  createInvoiceDraft,
  publishInvoice,
  createQuoteForInvoice,
  processVerifiedPayment,
  getInvoiceById,
  listExceptions,
  requestRefund,
  approveRefund,
  listRefunds,
  getReceiptByPublicId,
  listReceiptsForInvoice,
  getDailyReport,
  createWebhookEndpoint,
  verifyWebhookSignature,
  createApiKey,
  authenticateApiKey,
  revokeApiKey,
  getStore,
  listProducts,
  listPayments,
  startShift,
  endShift,
  shiftTotals,
  resolveException,
  type Db,
} from "../src/index.js";

const CONTRACT = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";
const ISSUER = Keypair.random().publicKey();
const USDC = { kind: "credit" as const, code: "USDC", issuer: ISSUER };

let db: Db;
let owner: Actor;
let cashier: Actor;
let accountant: Actor;
let storeId: string;

beforeAll(async () => {
  process.env.SETTLEMENT_ASSET_CODE = "USDC";
  process.env.SETTLEMENT_ASSET_ISSUER = ISSUER;
  process.env.NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID = CONTRACT;
  process.env.FX_RATE_SCALED = "85000";
  process.env.FX_FEE_BPS = "0";
  db = await createDb({ pgliteDir: "memory://" });
  await migrate(db);
  const seeded = await seed(db);
  storeId = seeded.storeId;
  owner = { userId: "usr_owner", merchantId: seeded.merchantId, storeId, role: "owner" };
  cashier = { userId: "usr_cashier", merchantId: seeded.merchantId, storeId, role: "cashier" };
  accountant = { userId: "usr_accountant", merchantId: seeded.merchantId, storeId, role: "accountant" };
});

async function makePublishedInvoice(priceMinor = "10000"): Promise<{ id: string; publicToken: string; seq: bigint; quoteAssetMinor: bigint }> {
  const draft = await createInvoiceDraft(db, owner, {
    storeId,
    localCurrency: "GHS",
    lines: [{ description: "Kente cloth", quantity: 1, unitPriceMinor: priceMinor, discountMinor: "0" }],
    discountMinor: "0",
    taxRateBps: 0,
  });
  const published = await publishInvoice(db, owner, draft.id);
  const { quote } = await createQuoteForInvoice(db, { invoiceId: published.id });
  return { id: published.id, publicToken: published.publicToken, seq: published.invoiceSeq, quoteAssetMinor: quote.assetAmountMinor };
}

function payment(seq: bigint, amountMinor: bigint, overrides: Partial<VerifiedPaymentEvent> = {}): VerifiedPaymentEvent {
  return {
    network: "testnet",
    txHash: "tx_" + Math.random().toString(36).slice(2) + Date.now().toString(36),
    eventIndex: 0,
    ledgerSequence: 12345,
    ledgerCloseTimeMs: BigInt(Date.now()),
    asset: USDC,
    from: Keypair.random().publicKey(),
    destination: { kind: "muxed_contract", contractId: CONTRACT, invoiceId: seq },
    amountMinor,
    successful: true,
    ...overrides,
  };
}

const net = { network: "testnet" as const, contractId: CONTRACT };

describe("invoices and quotes", () => {
  it("keeps a zero-total invoice as a draft and refuses to publish it", async () => {
    const draft = await createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Free item", quantity: 1, unitPriceMinor: "0", discountMinor: "0" }],
      discountMinor: "0",
      taxRateBps: 0,
    });
    await expect(publishInvoice(db, owner, draft.id)).rejects.toThrow("total above zero");
    expect((await getInvoiceById(db, owner, draft.id)).status).toBe("draft");
  });

  it("computes integer totals, assigns unique invoice ids and publishes immutably", async () => {
    const draft = await createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [
        { description: "Kente cloth", quantity: 2, unitPriceMinor: "25000", discountMinor: "0" },
        { description: "Delivery", quantity: 1, unitPriceMinor: "1500", discountMinor: "500" },
      ],
      discountMinor: "1000",
      taxRateBps: 1250,
    });
    expect(draft.status).toBe("draft");
    expect(draft.subtotalMinor).toBe(51500n);
    expect(draft.taxMinor).toBe(6250n);
    expect(draft.totalMinor).toBe(56250n);
    const published = await publishInvoice(db, owner, draft.id);
    expect(published.status).toBe("open");
    await expect(
      createInvoiceDraft(db, cashier, {
        storeId,
        localCurrency: "GHS",
        lines: [{ description: "x", quantity: 1, unitPriceMinor: "100", discountMinor: "0" }],
        discountMinor: "0",
        taxRateBps: 0,
      }),
    ).resolves.toBeDefined();
    const crossStore: Actor = { ...owner, storeId: "store_other" };
    await expect(getInvoiceById(db, crossStore, draft.id)).rejects.toBeInstanceOf(DomainError);
  });

  it("locks a quote, expires it, and requires consent to refresh", async () => {
    const { id } = await makePublishedInvoice();
    const now = Date.now();
    const next = await createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Fresh", quantity: 1, unitPriceMinor: "10000", discountMinor: "0" }],
      discountMinor: "0",
      taxRateBps: 0,
    });
    const fresh = await publishInvoice(db, owner, next.id);
    const first = await createQuoteForInvoice(db, { invoiceId: fresh.id, nowMs: now });
    expect(first.reused).toBe(false);
    expect(first.quote.assetAmountMinor).toBe(85_000_000n); // 100 GHS * 0.085 USDC
    const second = await createQuoteForInvoice(db, { invoiceId: fresh.id, nowMs: now + 1000 });
    expect(second.reused).toBe(true);
    expect(second.quote.id).toBe(first.quote.id);
    const id2 = id;
    void id2;
    await expect(
      createQuoteForInvoice(db, { invoiceId: fresh.id, nowMs: now + 10 * 60 * 1000 }),
    ).rejects.toMatchObject({ code: "QUOTE_EXPIRED" });
    const refreshed = await createQuoteForInvoice(db, {
      invoiceId: fresh.id,
      nowMs: now + 10 * 60 * 1000,
      consentToRefresh: true,
    });
    expect(refreshed.reused).toBe(false);
    expect(refreshed.quote.id).not.toBe(first.quote.id);
  });
});

describe("payment verification and reconciliation", () => {
  it("reconciles an exact payment, issues a receipt and is idempotent", async () => {
    const inv = await makePublishedInvoice();
    const event = payment(inv.seq, inv.quoteAssetMinor);
    const result = await processVerifiedPayment(db, event, net);
    expect(result.decision.kind).toBe("allocated");
    expect(result.receiptPublicId).toBeTruthy();
    const after = await getInvoiceById(db, owner, inv.id);
    expect(after.status).toBe("paid");
    expect(after.receivedMinor).toBe(inv.quoteAssetMinor);
    const receipt = await getReceiptByPublicId(db, result.receiptPublicId!);
    expect(receipt.txHash).toBe(event.txHash);
    expect(receipt.amountMinor).toBe(inv.quoteAssetMinor.toString());

    const dup = await processVerifiedPayment(db, event, net);
    expect(dup.duplicate).toBe(true);
    const still = await getInvoiceById(db, owner, inv.id);
    expect(still.receivedMinor).toBe(inv.quoteAssetMinor);
    expect((await listReceiptsForInvoice(db, inv.id)).length).toBe(1);
  });

  it("handles partial payments across two events", async () => {
    const inv = await makePublishedInvoice();
    const first = await processVerifiedPayment(db, payment(inv.seq, 40_000_000n), net);
    expect(first.decision.kind).toBe("allocated");
    const mid = await getInvoiceById(db, owner, inv.id);
    expect(mid.status).toBe("partially_paid");
    expect(mid.receivedMinor).toBe(40_000_000n);
    const second = await processVerifiedPayment(db, payment(inv.seq, 45_000_000n), net);
    expect(second.decision.kind).toBe("allocated");
    const done = await getInvoiceById(db, owner, inv.id);
    expect(done.status).toBe("paid");
    expect(done.receivedMinor).toBe(85_000_000n);
    expect((await listReceiptsForInvoice(db, inv.id)).length).toBe(2);
  });

  it("flags wrong asset, unknown reference and overpayment into the exception queue", async () => {
    const inv = await makePublishedInvoice();
    const wrongAsset = await processVerifiedPayment(
      db,
      payment(inv.seq, 85_000_000n, { asset: { kind: "native" } }),
      net,
    );
    expect(wrongAsset.decision).toMatchObject({ kind: "exception", reason: "wrong_asset" });
    const untouched = await getInvoiceById(db, owner, inv.id);
    expect(untouched.status).toBe("open");

    const unknown = await processVerifiedPayment(db, payment(999999n, 85_000_000n), net);
    expect(unknown.decision).toMatchObject({ kind: "exception", reason: "unknown_reference" });

    const over = await processVerifiedPayment(db, payment(inv.seq, 90_000_000n), net);
    expect(over.decision).toMatchObject({
      kind: "exception",
      reason: "overpayment",
      appliedMinor: 85_000_000n,
      excessMinor: 5_000_000n,
    });
    const settled = await getInvoiceById(db, owner, inv.id);
    expect(settled.status).toBe("paid");
    expect(settled.receivedMinor).toBe(85_000_000n);

    const exceptions = await listExceptions(db, owner);
    expect(exceptions.some((e) => e.reason === "wrong_asset")).toBe(true);
    expect(exceptions.some((e) => e.reason === "unknown_reference")).toBe(true);
    expect(exceptions.some((e) => e.reason === "overpayment" && e.status === "open")).toBe(true);

    const open = exceptions.find((e) => e.reason === "overpayment" && e.status === "open")!;
    const resolved = await resolveException(db, accountant, open.id, { action: "resolve", note: "Excess refunded separately" });
    expect(resolved.status).toBe("resolved");
    await expect(resolveException(db, accountant, open.id, { action: "resolve", note: "again" })).rejects.toThrow();
  });

  it("rejects wrong network and foreign contract destinations", async () => {
    const inv = await makePublishedInvoice();
    const wrongNet = await processVerifiedPayment(db, payment(inv.seq, 85_000_000n, { network: "public" }), net);
    expect(wrongNet.decision).toEqual({ kind: "rejected", reason: "wrong_network" });
    const foreign = await processVerifiedPayment(
      db,
      payment(inv.seq, 85_000_000n, {
        destination: { kind: "muxed_contract", contractId: "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFCT4", invoiceId: inv.seq },
      }),
      net,
    );
    expect(foreign.decision).toEqual({ kind: "rejected", reason: "wrong_destination" });
  });

  it("shows a rejected wrong-destination payment on both the ledger and the exceptions list", async () => {
    const inv = await makePublishedInvoice();
    await db.query("update invoices set contract_id = $1, status = 'cancelled' where id = $2", ["CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U", inv.id]);
    const eventId = "lev_wrong_destination_fixture";
    await db.query(
      `insert into ledger_events (
         id, network, tx_hash, event_index, ledger_sequence, ledger_close_time_ms, asset_key,
         from_address, to_address, amount_minor, invoice_id, outcome, outcome_reason, detail, applied_minor, excess_minor
       ) values ($1,'testnet',$2,0,6492407,$3,$4,$5,$6,'100000000',$7,'rejected','wrong_destination',null,'0','0')`,
      [eventId, "9a6377eba01e19a17666fc0c718a22268556c06eeecba3b1232a176610eebbb3", String(Date.now()), "credit:USDC:" + ISSUER, Keypair.random().publicKey(), CONTRACT + "#1", inv.id],
    );
    const ledger = await listPayments(db, owner);
    const listed = ledger.find((row) => row.id === eventId);
    expect(listed?.outcome).toBe("rejected");
    expect(listed?.outcomeReason).toBe("wrong_destination");
    const exceptions = await listExceptions(db, owner);
    const review = exceptions.find((row) => row.ledgerEventId === eventId);
    expect(review).toBeTruthy();
    expect(review?.reason).toBe("wrong_destination");
    expect(review?.status).toBe("open");
    const stillThere = await db.query("select id, outcome, invoice_id from ledger_events where id = $1", [eventId]);
    expect(stillThere.rows[0]?.outcome).toBe("rejected");
    expect(stillThere.rows[0]?.invoice_id).toBe(inv.id);
  });

  it("keeps an excessive discount from being saved and allows a discount equal to the amount", async () => {
    await expect(createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Cloth", quantity: 1, unitPriceMinor: "1000", discountMinor: "1001" }],
      discountMinor: "0",
      taxRateBps: 0,
    })).rejects.toMatchObject({ code: "INVALID_DISCOUNT" });
    await expect(createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Cloth", quantity: 1, unitPriceMinor: "1000", discountMinor: "0" }],
      discountMinor: "1001",
      taxRateBps: 0,
    })).rejects.toMatchObject({ code: "INVALID_DISCOUNT" });
    const equal = await createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Cloth", quantity: 1, unitPriceMinor: "1000", discountMinor: "1000" }],
      discountMinor: "0",
      taxRateBps: 0,
    });
    expect(equal.totalMinor).toBe(0n);
    await expect(publishInvoice(db, owner, equal.id)).rejects.toThrow(/above zero/);
  });

  it("marks late payments without losing them", async () => {
    const draft = await createInvoiceDraft(db, owner, {
      storeId,
      localCurrency: "GHS",
      lines: [{ description: "Late item", quantity: 1, unitPriceMinor: "10000", discountMinor: "0" }],
      discountMinor: "0",
      taxRateBps: 0,
      dueAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const published = await publishInvoice(db, owner, draft.id);
    const { quote } = await createQuoteForInvoice(db, { invoiceId: published.id });
    const res = await processVerifiedPayment(db, payment(published.invoiceSeq, quote.assetAmountMinor), net);
    expect(res.decision).toMatchObject({ kind: "allocated", late: true });
    const after = await getInvoiceById(db, owner, draft.id);
    expect(after.status).toBe("paid");
    expect(after.late).toBe(true);
  });
});

describe("refunds and permissions", () => {
  it("requires verified payment, owner approval and enforces the cumulative cap", async () => {
    const inv = await makePublishedInvoice();
    const pay = await processVerifiedPayment(db, payment(inv.seq, inv.quoteAssetMinor), net);
    const ledgerEventId = pay.ledgerEventId!;
    const req = await requestRefund(db, owner, {
      invoiceId: inv.id,
      ledgerEventId,
      amountMinor: 50_000_000n,
      destination: Keypair.random().publicKey(),
      assetCode: "USDC",
      assetIssuer: ISSUER,
      reason: "Customer returned one item",
    });
    expect(req.status).toBe("pending_approval");
    await expect(
      requestRefund(db, cashier, {
        invoiceId: inv.id,
        ledgerEventId,
        amountMinor: 10_000_000n,
        destination: Keypair.random().publicKey(),
        assetCode: "USDC",
        assetIssuer: ISSUER,
        reason: "Cashier attempt",
      }),
    ).resolves.toBeDefined(); // delegated cashier within 5 USDC cap
    await expect(
      requestRefund(db, cashier, {
        invoiceId: inv.id,
        ledgerEventId,
        amountMinor: 50_000_001n,
        destination: Keypair.random().publicKey(),
        assetCode: "USDC",
        assetIssuer: ISSUER,
        reason: "Above delegation cap",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      requestRefund(db, owner, {
        invoiceId: inv.id,
        ledgerEventId,
        amountMinor: 30_000_000n,
        destination: Keypair.random().publicKey(),
        assetCode: "USDC",
        assetIssuer: ISSUER,
        reason: "Too much",
      }),
    ).rejects.toMatchObject({ code: "OVER_REFUND" });

    const approved = await approveRefund(db, owner, req.id);
    expect(approved.status).toBe("approved");
    await expect(approveRefund(db, cashier, req.id)).rejects.toBeInstanceOf(DomainError);
    const all = await listRefunds(db, accountant);
    expect(all.length).toBeGreaterThanOrEqual(2);
  });

  it("rejects refunds that do not reference a verified payment", async () => {
    const inv = await makePublishedInvoice();
    await expect(
      requestRefund(db, owner, {
        invoiceId: inv.id,
        ledgerEventId: "lev_fake",
        amountMinor: 1n,
        destination: Keypair.random().publicKey(),
        assetCode: "USDC",
        assetIssuer: ISSUER,
        reason: "No payment",
      }),
    ).rejects.toThrow(/verified payment/i);
  });

  it("concurrent refund requests cannot exceed the received amount", async () => {
    const inv = await makePublishedInvoice();
    const pay = await processVerifiedPayment(db, payment(inv.seq, inv.quoteAssetMinor), net);
    const ledgerEventId = pay.ledgerEventId!;
    const attempt = (amount: bigint) =>
      requestRefund(db, owner, {
        invoiceId: inv.id,
        ledgerEventId,
        amountMinor: amount,
        destination: Keypair.random().publicKey(),
        assetCode: "USDC",
        assetIssuer: ISSUER,
        reason: "Concurrent request",
      });
    const results = await Promise.allSettled([attempt(50_000_000n), attempt(50_000_000n), attempt(20_000_000n)]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const big = results.filter(
      (r, i) => i < 2 && r.status === "fulfilled",
    );
    expect(big.length).toBe(1);
    const total = fulfilled.reduce((sum, r) => sum + (r as PromiseFulfilledResult<{ amountMinor: bigint }>).value.amountMinor, 0n);
    expect(total <= 85_000_000n).toBe(true);
  });
});

describe("reports, developers and POS", () => {
  it("produces a daily report that reconciles to ledger and refunds", async () => {
    const now = Date.now();
    const report = await getDailyReport(db, accountant, { fromMs: now - 86_400_000, toMs: now + 60_000 });
    const settled = BigInt(report.totals.settledAssetMinor);
    expect(settled).toBeGreaterThan(0n);
    const sumRows = report.rows.reduce((sum, r) => sum + BigInt(r.settledAssetMinor), 0n);
    expect(sumRows).toBe(settled);
    const rowSum = report.rows.reduce((sum, r) => sum + BigInt(r.netAssetMinor), 0n);
    expect(rowSum).toBe(BigInt(report.totals.netAssetMinor));
    await expect(getDailyReport(db, cashier, { fromMs: now - 1000, toMs: now + 1000 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("signs and verifies webhook payloads with replay protection", async () => {
    const endpoint = await createWebhookEndpoint(db, owner, { url: "https://example.com/hooks", description: "test" });
    const body = JSON.stringify({ event: "payment.confirmed", amount: "1" });
    const ts = Math.floor(Date.now() / 1000);
    const sig = `t=${ts},v1=` + createHmacFor(endpoint.secret, `${ts}.${body}`);
    expect(verifyWebhookSignature(endpoint.secret, sig, body, Date.now())).toBe(true);
    expect(verifyWebhookSignature(endpoint.secret, sig, body, Date.now() + 10 * 60 * 1000)).toBe(false);
    expect(verifyWebhookSignature(endpoint.secret, sig, body + " ", Date.now())).toBe(false);
  });

  it("creates scoped API keys, authenticates them and revokes them", async () => {
    const created = await createApiKey(db, owner, { name: "Shop plugin", scopes: ["invoice:read", "payment:read"] });
    expect(created.key.startsWith("sk_test_")).toBe(true);
    const actor = await authenticateApiKey(db, created.key);
    expect(actor?.merchantId).toBe(owner.merchantId);
    expect(actor?.scopes).toContain("invoice:read");
    await revokeApiKey(db, owner, created.id);
    expect(await authenticateApiKey(db, created.key)).toBeNull();
    await expect(createApiKey(db, cashier, { name: "nope", scopes: ["invoice:read"] })).rejects.toBeInstanceOf(DomainError);
  });

  it("tracks a POS shift with verified ledger totals only", async () => {
    const shift = await startShift(db, cashier, 10_000n);
    const inv = await makePublishedInvoice();
    await processVerifiedPayment(db, payment(inv.seq, inv.quoteAssetMinor), net);
    const ended = await endShift(db, cashier, shift.id, 0n);
    const totals = await shiftTotals(db, ended);
    expect(totals.confirmedMinor).toBeGreaterThanOrEqual(85_000_000n);
    expect(totals.paymentsCount).toBeGreaterThanOrEqual(1);
    const products = await listProducts(db, cashier);
    expect(products.length).toBe(3);
    expect((await getStore(db, storeId)).contractId).toBe(CONTRACT);
  });
});

function createHmacFor(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}
