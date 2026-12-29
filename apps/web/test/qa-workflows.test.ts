import { describe, expect, it } from "vitest";
import { previewInvoice } from "../lib/invoice-preview";
import { blankInvoiceWork, blankLine, cartStorageKey, hasUnsavedInvoice, parseStoredCart, productMatches, staleCartItems, type CartItem } from "../lib/work-drafts";

const line = { ...blankLine(1), description: "Local QA item", unitPrice: "19.99", quantity: "3", discount: "2.00" };
const product = { id: "item-1", name: "Kente Tote Bag", sku: "AT-KTB", active: true, priceMinor: "18000" };
const cart: CartItem[] = [{ key: "key-1", productId: product.id, name: product.name, priceMinor: product.priceMinor, quantity: 3 }];

describe("invoice composer persona regression", () => {
  it("calculates exact discounted, taxed amounts", () => {
    const result = previewInvoice([line], "7.50", "12.5");
    expect(result.error).toBeNull();
    expect(result.subtotal).toBe(5997n);
    expect(result.discount).toBe(950n);
    expect(result.tax).toBe(631n);
    expect(result.total).toBe(5678n);
  });
  it.each(["0", "-1", "1.5", "1000001", "2e2", "999999999"])("rejects invalid quantity %s with field-specific error", quantity => {
    const result = previewInvoice([{ ...line, quantity }], "", "0");
    expect(result.errors["qty-1"]).toContain("1,000,000");
    expect(result.lines[0]).toBeNull();
  });
  it.each(["0.001", "-10", "foo"])("flags invalid price %s", unitPrice => {
    expect(previewInvoice([{ ...line, unitPrice }], "", "0").errors["price-1"]).toContain("valid price");
  });
  it("identifies both line and invoice discount errors", () => {
    expect(previewInvoice([{ ...line, discount: "60" }], "", "0").errors["disc-1"]).toContain("exceed");
    expect(previewInvoice([line], "58", "0").errors.invoiceDiscount).toContain("exceed");
  });
  it("preserves independently valid line previews while blocking invalid totals", () => {
    const result = previewInvoice([line, { ...blankLine(2), description: "Second" }, { ...line, key: 3 }], "", "0");
    expect(result.error).toContain("Line 2");
    expect(result.lines.map(x => x?.net ?? null)).toEqual([5797n, null, 5797n]);
  });
  it.each(["-1", "101", "12.345"])("flags invalid tax %s", rate => {
    expect(previewInvoice([line], "", rate).errors.taxRate).toContain("0 and 100%");
  });
  it("preserves valid zero-value draft calculation and enforces 100-line cap", () => {
    const result = previewInvoice([{ ...line, unitPrice: "0", discount: "" }], "", "0");
    expect(result.error).toBeNull();
    expect(result.total).toBe(0n);
    expect(previewInvoice(Array.from({ length: 101 }, (_, i) => ({ ...line, key: i })), "", "0").errors.lines).toContain("100");
  });
  it("distinguishes dirty private data from clean or saved work for reload warning", () => {
    expect(hasUnsavedInvoice(blankInvoiceWork())).toBe(false);
    expect(hasUnsavedInvoice({ ...blankInvoiceWork(), customerContact: "qa@example.invalid" })).toBe(true);
    expect(hasUnsavedInvoice({ ...blankInvoiceWork(), uncertain: true })).toBe(true);
    expect(hasUnsavedInvoice({ ...blankInvoiceWork(), savedDraftId: "invoice-1" })).toBe(false);
  });
});

describe("POS draft recovery and catalog changes", () => {
  it("separates authenticated session scopes", () => {
    expect(cartStorageKey("owner-store-a")).not.toBe(cartStorageKey("cashier-store-a"));
    expect(cartStorageKey("owner-store-a")).not.toBe(cartStorageKey("owner-store-b"));
  });
  it("round trips validated cart with ambiguous checkout marker", () => {
    const work = { items: cart, checkoutPending: true };
    expect(parseStoredCart(JSON.stringify(work))).toEqual(work);
  });
  it.each([
    { items: [...cart, ...cart], checkoutPending: false },
    { items: [{ ...cart[0], quantity: 0 }], checkoutPending: false },
    { items: [{ ...cart[0], quantity: 1001 }], checkoutPending: false },
    { items: [{ ...cart[0], priceMinor: "2e2" }], checkoutPending: false },
    { items: [{ ...cart[0], productId: null, name: "Private customer" }], checkoutPending: false },
  ])("rejects corrupted, duplicate or non-cart storage %j", value => {
    expect(parseStoredCart(JSON.stringify(value))).toEqual({ items: [], checkoutPending: false });
  });
  it("matches name and SKU without exposing archived products", () => {
    expect(productMatches(product, "  kente  ")).toBe(true);
    expect(productMatches(product, "at-ktb")).toBe(true);
    expect(productMatches({ ...product, active: false }, "AT-KTB")).toBe(false);
  });
  it("requires review if current price or availability differs from retained cart", () => {
    expect(staleCartItems(cart, [product])).toHaveLength(0);
    expect(staleCartItems(cart, [{ ...product, priceMinor: "1" }])).toEqual(cart);
    expect(staleCartItems(cart, [{ ...product, active: false }])).toEqual(cart);
    expect(staleCartItems(cart, [])).toEqual(cart);
  });
});
