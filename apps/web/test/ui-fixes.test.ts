import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as React from "react";
(globalThis as any).React = React;
import { renderToStaticMarkup } from "react-dom/server";
import { StrKey } from "@stellar/stellar-sdk";

const state = vi.hoisted(() => ({ db: null as any, session: null as any }));
vi.mock("@sottolink/db", async (original) => {
  const actual = await original<typeof import("@sottolink/db")>();
  return { ...actual, getDb: async () => state.db };
});
vi.mock("../lib/auth", () => ({
  requireSession: async () => state.session,
  sessionActor: (s: any) => ({ userId: s.userId, merchantId: s.merchantId, storeId: s.storeId, role: s.role }),
}));
vi.mock("@/lib/auth", () => ({
  requireSession: async () => state.session,
  sessionActor: (s: any) => ({ userId: s.userId, merchantId: s.merchantId, storeId: s.storeId, role: s.role }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
vi.mock("@/lib/display", async () => await import("../lib/display"));
vi.mock("@/lib/view", async () => await import("../lib/view"));
vi.mock("@/lib/client", async () => await import("../lib/client"));
vi.mock("@/lib/refund-validation", async () => await import("../lib/refund-validation"));
vi.mock("@/components/ExceptionActions", async () => await import("../components/ExceptionActions"));
vi.mock("@/components/RefundsClient", async () => await import("../components/RefundsClient"));
vi.mock("@/components/BrandIcon", async () => await import("../components/BrandIcon"));

import { createDb, migrate, seed, getStore, createInvoiceDraft } from "@sottolink/db";
import { assetDetails } from "../lib/display";
import { isRefundAddress, refundRemaining, validateRefundAmount } from "../lib/refund-validation";
import DashboardPage from "../app/(app)/dashboard/page";
import ExceptionsPage from "../app/(app)/exceptions/page";
import RefundsPage from "../app/(app)/refunds/page";
import ReceiptPage from "../app/receipt/[token]/page";

const issuer = "GBCYZ2A2U2L4C7FGNORH73EGZ427MIA7WPKVB34NM6WO2BM2YTQ6Y7S5";
const otherIssuer = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 7));
let invoice: any;

const html = (el: any) => renderToStaticMarkup(el);
const text = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("refund validation", () => {
  it("accepts valid account and muxed addresses and rejects mistyped ones", () => {
    const muxed = StrKey.encodeMed25519PublicKey(Buffer.alloc(40, 3));
    expect(isRefundAddress(issuer)).toBe(true);
    expect(isRefundAddress("  " + issuer + "  ")).toBe(true);
    expect(isRefundAddress(muxed)).toBe(true);
    for (const bad of ["", "invalid", issuer.slice(0, -1), issuer.slice(0, -1) + "A", issuer.toLowerCase(),
      StrKey.encodeContract(Buffer.alloc(32, 1)), "S".repeat(56)]) {
      expect(isRefundAddress(bad)).toBe(false);
    }
  });
  it("enforces positive amounts and the remaining refund limit", () => {
    expect(validateRefundAmount("8.50", 7, "USDC", "85000000").error).toBeNull();
    expect(validateRefundAmount("8.51", 7, "USDC", "85000000").error).toContain("more than");
    expect(validateRefundAmount("999999", 7, "USDC", "85000000").error).toContain("more than");
    for (const bad of ["", "0", "-1", "abc", "1.001"]) {
      expect(validateRefundAmount(bad, 7, "USDC", "85000000").error).not.toBeNull();
    }
    expect(refundRemaining("100", "30")).toBe("70");
    expect(refundRemaining("100", "130")).toBe("0");
  });
  it("reads the currency from the actual payment", () => {
    expect(assetDetails("native")).toEqual({ code: "XLM", identity: "XLM" });
    expect(assetDetails("credit:EUR:" + otherIssuer)).toEqual({ code: "EUR", identity: "EUR:" + otherIssuer });
    expect(assetDetails("contract:CABC")).toEqual({ code: "", identity: "contract:CABC" });
  });
});

describe("merchant page display", () => {
  beforeAll(async () => {
    state.db = await createDb({ pgliteDir: "memory://" });
    await migrate(state.db);
    const seeded = await seed(state.db);
    state.session = { userId: "usr_owner", email: "owner@sottolink.test", name: "Ama", merchantId: seeded.merchantId,
      storeId: seeded.storeId, role: "owner", storeName: "Test shop" };
    const actor = { userId: "usr_owner", merchantId: seeded.merchantId, storeId: seeded.storeId, role: "owner" as const };
    invoice = await createInvoiceDraft(state.db, actor, { storeId: seeded.storeId, localCurrency: "GHS", discountMinor: "0",
      taxRateBps: 0, lines: [{ description: "Test", quantity: 1, unitPriceMinor: "10000", discountMinor: "0" }] });
    const db = state.db;
    await db.query("update invoices set status='paid', public_token='pub_CH3J7VMYZABCDEF', received_minor=85000000 where id=$1", [invoice.id]);
    const now = 1798485811000;
    const insert = async (id: string, amount: number, applied: number, outcome: string, reason: string | null, invoiceId: string | null, key: string, time: number) => {
      await db.query(
        "insert into ledger_events (id,network,tx_hash,event_index,ledger_sequence,ledger_close_time_ms,asset_key,amount_minor,invoice_id,outcome,outcome_reason,applied_minor,excess_minor) values ($1,'testnet',$1,0,100,$2,$3,$4,$5,$6,$7,$8,$9)",
        [id, time, key, amount, invoiceId, outcome, reason, applied, amount-applied]);
    };
    await insert("allocated",85000000,85000000,"allocated",null,invoice.id,"credit:USDC:"+issuer,now);
    await insert("held",250000000,0,"exception","unknown_reference",invoice.id,"credit:EUR:"+otherIssuer,now-1000);
    await insert("rejected",100000000,0,"rejected","wrong_destination",invoice.id,"native",now-2000);
    await db.query("insert into exceptions (id,merchant_id,store_id,ledger_event_id,invoice_id,reason,amount_minor,excess_minor,detail) values ('exc1',$1,$2,'held',$3,'unknown_reference',0,250000000,'Held payment')",
      [seeded.merchantId,seeded.storeId,invoice.id]);
    await db.query("insert into receipts (id,public_token,invoice_id,ledger_event_id,amount_minor,asset_label,tx_hash,network,ledger_sequence,ledger_close_time_ms,issued_at_ms) values ('r1','rcpt_test',$1,'allocated',85000000,$2,'allocated','testnet',100,$3,$3)",
      [invoice.id,"USDC:"+issuer,now]);
    for (const [id,amount,status] of [["rf1",15000000,"pending_approval"],["rf2",10000000,"confirmed"],["rf3",20000000,"rejected"]] as const) {
      await db.query("insert into refunds (id,merchant_id,store_id,invoice_id,ledger_event_id,amount_minor,destination,asset_code,asset_issuer,reason,status,requested_by) values ($1,$2,$3,$4,'allocated',$5,$6,'USDC',$7,'Test refund',$8,'usr_owner')",
        [id,seeded.merchantId,seeded.storeId,invoice.id,amount,issuer,issuer,status]);
    }
    expect(await getStore(db,seeded.storeId,seeded.merchantId)).toBeTruthy();
  });
  afterAll(async () => { await state.db?.close(); });

  it("shows received and applied amounts, matching invoice identifiers and only actionable exceptions", async () => {
    const t = text(html(await DashboardPage()));
    expect(t).toContain("Received 25.0000000 EUR");
    expect(t).toContain("Applied 0.0000000 EUR");
    expect(t).toContain("Received 8.5000000 USDC");
    expect(t).toContain("Applied 8.5000000 USDC");
    expect(t).toContain("H3J7VMYZ");
    expect(t).toContain("Open exceptions 1");
  });

  it("labels exception currencies and separates rejected payments", async () => {
    const markup = html(await ExceptionsPage());
    const start = markup.indexOf('aria-label="Rejected payments"');
    expect(start).toBeGreaterThan(0);
    const openPart = text(markup.slice(0,start));
    const rejectedPart = text(markup.slice(start));
    expect(openPart).toContain("Open (1)");
    expect(openPart).toContain("Held amount 25.0000000 EUR");
    expect(openPart).toContain("EUR:"+otherIssuer);
    expect(openPart).not.toContain("This payment was rejected");
    expect(rejectedPart).toContain("Rejected payments (1)");
    expect(rejectedPart).toContain("10.0000000 XLM");
    expect(rejectedPart).toContain("This payment was rejected");
    expect(rejectedPart).not.toContain("Review exception");
  });

  it("shows the remaining invoice refund amount after pending and confirmed refunds", async () => {
    const markup = html(await RefundsPage());
    expect(text(markup)).toContain("Available to refund for this invoice: 6.0000000");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Request refund<\/button>|<button[^>]*disabled=""[^>]*>Request refund/);
  });

  it("labels both receipt times as UTC and keeps the original timestamp", async () => {
    const markup = html(await ReceiptPage({ params: Promise.resolve({ token: "rcpt_test" }) }));
    const iso = new Date(1798485811000).toISOString();
    expect(text(markup)).toContain("Ledger close time (UTC)");
    expect(text(markup)).toContain("Receipt issued (UTC)");
    expect(markup.split('dateTime="'+iso+'"').length-1).toBe(2);
    expect(markup).toContain("1798485811000 ms");
  });
});
