import { expect, it } from "vitest";
import type { InvoiceRecord } from "@sottolink/db";
import { invoiceView, publicInvoiceView } from "../lib/view";
it("merchant-only invoice details are absent in the public checkout payload", () => {
  const invoice = {
    id:"inv_test",merchantId:"merchant",storeId:"store",publicToken:"pub",invoiceSeq:1n,status:"open",localCurrency:"GHS",localDecimals:2,
    asset:{kind:"credit",code:"USDC",issuer:"issuer"},assetDecimals:7,subtotalMinor:100n,lineDiscountMinor:0n,invoiceDiscountMinor:0n,
    taxableMinor:100n,taxRateBps:0,taxMinor:0n,totalMinor:100n,expectedAssetMinor:850000n,receivedMinor:0n,late:false,
    customerName:"Private customer",customerContact:"private@example.invalid",notes:"Private internal note",contractId:"router",dueAtMs:null,
    publishedAt:null,paidAtMs:null,version:1,createdBy:"owner",createdAt:"",updatedAt:"",lines:[]
  } satisfies InvoiceRecord;
  expect(invoiceView(invoice).customerContact).toBe("private@example.invalid");
  const result=publicInvoiceView(invoice);
  expect(result.customerName).toBeNull();expect(result.customerContact).toBeNull();expect(result.notes).toBeNull();
  expect(result.assetIssuer).toBe("issuer");expect(result.totalMinor).toBe("100");
});
