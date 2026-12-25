import { describe, expect, it } from "vitest";
import {
  calculateInvoiceTotals,
  canTransitionInvoice,
  assertTransitionInvoice,
  DomainError,
  checkRefundCap,
  assertRefundAllowed,
  canCashierRefund,
  canApproveRefund,
  can,
  createQuote,
  assertQuoteUsable,
  isQuoteExpired,
  formatMinor,
  parseDecimalToMinor,
  roundHalfUpDiv,
  reconcilePayment,
  assertCan,
  type Actor,
  type VerifiedPaymentEvent,
  type InvoiceForReconcile,
  type FxQuote,
  type AssetId,
} from "../src/index.js";

const USDC: AssetId = {
  kind: "credit",
  code: "USDC",
  issuer: "GTESTISSUERAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
};
const CONTRACT = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";
const OTHER_CONTRACT = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFCT4";

describe("money", () => {
  it("rounds half up and rejects negative inputs", () => {
    expect(roundHalfUpDiv(5n, 2n)).toBe(3n);
    expect(roundHalfUpDiv(4n, 2n)).toBe(2n);
    expect(roundHalfUpDiv(1n, 3n)).toBe(0n);
    expect(() => roundHalfUpDiv(-1n, 2n)).toThrow();
    expect(() => roundHalfUpDiv(1n, 0n)).toThrow();
  });

  it("parses and formats exact decimals", () => {
    expect(parseDecimalToMinor("1250.50", 2)).toBe(125050n);
    expect(parseDecimalToMinor("0.0000001", 7)).toBe(1n);
    expect(formatMinor(125050n, 2)).toBe("1250.50");
    expect(formatMinor(1n, 7)).toBe("0.0000001");
    expect(formatMinor(0n, 2)).toBe("0.00");
    expect(() => parseDecimalToMinor("1.999", 2)).toThrow();
    expect(() => parseDecimalToMinor("1e3", 2)).toThrow();
  });
});

describe("invoice totals", () => {
  it("computes subtotal, discounts and tax in integer minor units", () => {
    const totals = calculateInvoiceTotals({
      lines: [
        { description: "Kente cloth", quantity: 2, unitPriceMinor: 25000n },
        { description: "Delivery", quantity: 1, unitPriceMinor: 1500n, discountMinor: 500n },
      ],
      discountMinor: 1000n,
      taxRateBps: 1250, // 12.5% VAT
    });
    expect(totals.subtotalMinor).toBe(51500n);
    expect(totals.lineDiscountMinor).toBe(500n);
    expect(totals.taxableMinor).toBe(50000n);
    expect(totals.taxMinor).toBe(6250n);
    expect(totals.totalMinor).toBe(56250n);
  });

  it("rounds tax half up on odd bases", () => {
    const totals = calculateInvoiceTotals({
      lines: [{ description: "Item", quantity: 1, unitPriceMinor: 5n }],
      taxRateBps: 500, // 5% of 5 = 0.25 -> 0
    });
    expect(totals.taxMinor).toBe(0n);
    const totals2 = calculateInvoiceTotals({
      lines: [{ description: "Item", quantity: 1, unitPriceMinor: 10n }],
      taxRateBps: 500, // 5% of 10 = 0.5 -> 1 (half up)
    });
    expect(totals2.taxMinor).toBe(1n);
  });

  it("rejects invalid inputs", () => {
    expect(() => calculateInvoiceTotals({ lines: [] })).toThrow(DomainError);
    expect(() =>
      calculateInvoiceTotals({ lines: [{ description: "x", quantity: 0, unitPriceMinor: 100n }] }),
    ).toThrowError(/quantity/i);
    expect(() =>
      calculateInvoiceTotals({
        lines: [{ description: "x", quantity: 1, unitPriceMinor: 100n, discountMinor: 101n }],
      }),
    ).toThrowError(/discount/i);
    expect(() =>
      calculateInvoiceTotals({ lines: [{ description: "x", quantity: 1, unitPriceMinor: 100n }], taxRateBps: 10001 }),
    ).toThrowError(/Tax rate/i);
    expect(() =>
      calculateInvoiceTotals({
        lines: [{ description: "x", quantity: 1, unitPriceMinor: 100n }],
        discountMinor: 101n,
      }),
    ).toThrowError(/discount/i);
  });

  it("handles very large amounts without precision loss", () => {
    const big = 9_000_000_000_000_000n; // beyond Number.MAX_SAFE_INTEGER
    const totals = calculateInvoiceTotals({
      lines: [{ description: "Wholesale lot", quantity: 3, unitPriceMinor: big }],
      taxRateBps: 250,
    });
    expect(totals.subtotalMinor).toBe(27_000_000_000_000_000n);
    expect(totals.taxMinor).toBe(675_000_000_000_000n);
    expect(totals.totalMinor).toBe(27_675_000_000_000_000n);
  });
});

describe("invoice state machine", () => {
  it("allows only valid transitions", () => {
    expect(canTransitionInvoice("draft", "open")).toBe(true);
    expect(canTransitionInvoice("open", "partially_paid")).toBe(true);
    expect(canTransitionInvoice("partially_paid", "paid")).toBe(true);
    expect(canTransitionInvoice("paid", "open")).toBe(false);
    expect(canTransitionInvoice("cancelled", "open")).toBe(false);
    expect(() => assertTransitionInvoice("paid", "partially_paid")).toThrow(DomainError);
  });
});

describe("fx quote", () => {
  const baseQuote = (): FxQuote =>
    createQuote({
      id: "q_1",
      localCurrency: "GHS",
      localAmountMinor: 10000n,
      localDecimals: 2,
      assetCode: "USDC",
      assetDecimals: 7,
      rateScaled: 85000n, // 0.085 USDC per GHS
      rateScale: 6,
      feeBps: 100, // 1%
      ttlSeconds: 120,
      nowMs: 1_700_000_000_000,
      source: "test-fixture",
    });

  it("converts with exact integer arithmetic and discloses fees", () => {
    const q = baseQuote();
    // 100 GHS * 0.085 = 8.5 USDC = 85_000_000 base units; fee 1% = 850_000
    expect(q.assetAmountMinor).toBe(85_850_000n);
    expect(q.expiresAtMs).toBe(1_700_000_120_000);
    expect(q.feeBps).toBe(100);
  });

  it("expires deterministically", () => {
    const q = baseQuote();
    expect(isQuoteExpired(q, q.expiresAtMs - 1)).toBe(false);
    expect(isQuoteExpired(q, q.expiresAtMs)).toBe(true);
    expect(() => assertQuoteUsable(q, q.expiresAtMs)).toThrow(DomainError);
    expect(() => assertQuoteUsable(q, q.expiresAtMs)).toThrowError(/expired/i);
  });

  it("never rounds to a free payment", () => {
    const q = createQuote({
      id: "q_2",
      localCurrency: "GHS",
      localAmountMinor: 1n,
      rateScaled: 85000n,
      rateScale: 6,
      feeBps: 0,
      nowMs: 0,
      source: "test",
    });
    expect(q.assetAmountMinor).toBe(8500n);
  });
});

describe("reconciliation", () => {
  const now = 1_800_000_000_000;
  const invoice = (overrides: Partial<InvoiceForReconcile> = {}): InvoiceForReconcile => ({
    id: "inv_1",
    invoiceSeq: 42n,
    status: "open",
    localCurrency: "GHS",
    asset: USDC,
    totalMinor: 100_000_000n,
    receivedMinor: 0n,
    dueAtMs: now + 86_400_000,
    contractId: CONTRACT,
    settlementAddress: CONTRACT,
    ...overrides,
  });

  const payment = (overrides: Partial<VerifiedPaymentEvent> = {}): VerifiedPaymentEvent => ({
    network: "testnet",
    txHash: "abc123",
    eventIndex: 0,
    ledgerSequence: 100,
    ledgerCloseTimeMs: BigInt(now),
    asset: USDC,
    from: "GPAYER",
    destination: { kind: "muxed_contract", contractId: CONTRACT, invoiceId: 42n },
    amountMinor: 100_000_000n,
    successful: true,
    ...overrides,
  });

  const config = { network: "testnet" as const, contractId: CONTRACT };

  it("allocates an exact payment and marks paid", () => {
    const d = reconcilePayment(payment(), invoice(), config);
    expect(d).toMatchObject({ kind: "allocated", appliedMinor: 100_000_000n, newStatus: "paid", late: false });
  });

  it("allocates partial payments and accumulates", () => {
    const d = reconcilePayment(payment({ amountMinor: 40_000_000n }), invoice(), config);
    expect(d).toMatchObject({ kind: "allocated", appliedMinor: 40_000_000n, newStatus: "partially_paid", receivedMinor: 40_000_000n });
    const d2 = reconcilePayment(
      payment({ txHash: "def456", amountMinor: 60_000_000n }),
      invoice({ status: "partially_paid", receivedMinor: 40_000_000n }),
      config,
    );
    expect(d2).toMatchObject({ kind: "allocated", newStatus: "paid", receivedMinor: 100_000_000n });
  });

  it("is idempotent for duplicate events", () => {
    const d = reconcilePayment(payment(), invoice(), config, {
      network: "testnet",
      txHash: "abc123",
      eventIndex: 0,
    });
    expect(d).toEqual({ kind: "duplicate", reason: expect.any(String) });
  });

  it("flags overpayment and only credits the outstanding amount", () => {
    const d = reconcilePayment(payment({ amountMinor: 120_000_000n }), invoice(), config);
    expect(d).toMatchObject({
      kind: "exception",
      reason: "overpayment",
      appliedMinor: 100_000_000n,
      excessMinor: 20_000_000n,
    });
  });

  it("never credits a wrong asset", () => {
    const d = reconcilePayment(
      payment({ asset: { kind: "native" } }),
      invoice(),
      config,
    );
    expect(d).toMatchObject({ kind: "exception", reason: "wrong_asset", appliedMinor: 0n });
  });

  it("rejects an unknown invoice id and a foreign contract", () => {
    expect(
      reconcilePayment(payment({ destination: { kind: "muxed_contract", contractId: CONTRACT, invoiceId: 999n } }), invoice(), config),
    ).toMatchObject({ kind: "exception", reason: "unknown_reference" });
    expect(
      reconcilePayment(payment({ destination: { kind: "muxed_contract", contractId: OTHER_CONTRACT, invoiceId: 42n } }), invoice(), config),
    ).toEqual({ kind: "rejected", reason: "wrong_destination" });
  });

  it("routes two invoices sharing one contract by their unique id", () => {
    const invA = invoice({ id: "inv_a", invoiceSeq: 42n });
    const invB = invoice({ id: "inv_b", invoiceSeq: 43n });
    const dA = reconcilePayment(payment({ destination: { kind: "muxed_contract", contractId: CONTRACT, invoiceId: 42n } }), invA, config);
    const dB = reconcilePayment(
      payment({ txHash: "bbb", destination: { kind: "muxed_contract", contractId: CONTRACT, invoiceId: 43n } }),
      invB,
      config,
    );
    expect(dA.kind).toBe("allocated");
    expect(dB.kind).toBe("allocated");
  });

  it("flags late payments without rejecting them", () => {
    const d = reconcilePayment(
      payment({ ledgerCloseTimeMs: BigInt(now + 2 * 86_400_000) }),
      invoice({ dueAtMs: now }),
      config,
    );
    expect(d).toMatchObject({ kind: "allocated", late: true, newStatus: "paid" });
  });

  it("rejects wrong network, unsuccessful and zero amounts", () => {
    expect(reconcilePayment(payment({ network: "public" }), invoice(), config)).toEqual({ kind: "rejected", reason: "wrong_network" });
    expect(reconcilePayment(payment({ successful: false }), invoice(), config)).toEqual({ kind: "rejected", reason: "unsuccessful" });
    expect(reconcilePayment(payment({ amountMinor: 0n }), invoice(), config)).toEqual({ kind: "rejected", reason: "zero_amount" });
  });

  it("holds payments for paid or cancelled invoices", () => {
    expect(reconcilePayment(payment(), invoice({ status: "paid", receivedMinor: 100_000_000n }), config)).toMatchObject({
      kind: "exception",
      reason: "invoice_not_payable",
    });
  });

  it("supports the explicit reference fallback when a plain contract address is used", () => {
    const d = reconcilePayment(
      payment({ destination: { kind: "contract", contractId: CONTRACT }, reference: "42" }),
      invoice(),
      config,
    );
    expect(d.kind).toBe("allocated");
  });
});

describe("refunds", () => {
  it("enforces the cumulative cap including pending refunds", () => {
    expect(
      checkRefundCap({
        receivedMinor: 100n,
        refundedConfirmedMinor: 30n,
        refundedPendingMinor: 20n,
        requestedMinor: 50n,
      }),
    ).toMatchObject({ allowed: true, remainingMinor: 50n });
    expect(() =>
      assertRefundAllowed({
        receivedMinor: 100n,
        refundedConfirmedMinor: 30n,
        refundedPendingMinor: 20n,
        requestedMinor: 51n,
      }),
    ).toThrowError(/remaining/i);
  });

  it("rejects refunds with no verified receipt", () => {
    expect(
      checkRefundCap({ receivedMinor: 0n, refundedConfirmedMinor: 0n, refundedPendingMinor: 0n, requestedMinor: 1n }),
    ).toMatchObject({ allowed: false, reason: "nothing_received" });
  });

  it("enforces delegated cashier limits, scope, expiry and revocation", () => {
    const now = 10_000n;
    const delegation = { storeId: "s1", cashierUserId: "u1", refundLimitMinor: 5000n, expiresAtMs: 20_000, revokedAtMs: null };
    expect(canCashierRefund(delegation, "s1", Number(now), 5000n).allowed).toBe(true);
    expect(canCashierRefund(delegation, "s1", Number(now), 5001n).allowed).toBe(false);
    expect(canCashierRefund(delegation, "s2", Number(now), 100n).allowed).toBe(false);
    expect(canCashierRefund({ ...delegation, expiresAtMs: 10_000 }, "s1", Number(now), 100n).allowed).toBe(false);
    expect(canCashierRefund({ ...delegation, revokedAtMs: 9_000 }, "s1", Number(now), 100n).allowed).toBe(false);
    expect(canCashierRefund(null, "s1", Number(now), 100n).allowed).toBe(false);
  });

  it("only owners approve refunds", () => {
    const owner: Actor = { userId: "u1", merchantId: "m1", storeId: "s1", role: "owner" };
    const cashier: Actor = { userId: "u2", merchantId: "m1", storeId: "s1", role: "cashier" };
    expect(canApproveRefund(owner, "s1")).toBe(true);
    expect(canApproveRefund(cashier, "s1")).toBe(false);
    expect(canApproveRefund(owner, "s2")).toBe(false);
  });
});

describe("permissions", () => {
  const cashier: Actor = { userId: "u2", merchantId: "m1", storeId: "s1", role: "cashier" };
  const owner: Actor = { userId: "u1", merchantId: "m1", storeId: "s1", role: "owner" };
  const accountant: Actor = { userId: "u3", merchantId: "m1", storeId: "s1", role: "accountant" };

  it("denies cashier treasury, wallet and refund capabilities", () => {
    expect(can(cashier, "pos:operate")).toBe(true);
    expect(can(cashier, "refund:create")).toBe(false);
    expect(can(cashier, "refund:approve")).toBe(false);
    expect(can(cashier, "wallet:change")).toBe(false);
    expect(can(cashier, "treasury:read")).toBe(false);
    expect(can(cashier, "developer:manage")).toBe(false);
  });

  it("limits accountant to read/report functions", () => {
    expect(can(accountant, "report:read")).toBe(true);
    expect(can(accountant, "invoice:create")).toBe(false);
    expect(can(accountant, "refund:approve")).toBe(false);
  });

  it("rejects cross-store reads", () => {
    expect(() => assertCan(owner, "invoice:read", "s2")).toThrowError(/not a member/i);
  });
});
