/** Unsubmitted work is isolated from server-backed invoices and payments. */
export interface DraftLine {
  key: number;
  description: string;
  quantity: string;
  unitPrice: string;
  discount: string;
}

export interface InvoiceWork {
  lines: DraftLine[];
  customerName: string;
  customerContact: string;
  dueAt: string;
  taxRate: string;
  invoiceDiscount: string;
  notes: string;
  uncertain: boolean;
  savedDraftId: string | null;
}

export function blankLine(key: number): DraftLine {
  return { key, description: "", quantity: "1", unitPrice: "", discount: "" };
}

export function blankInvoiceWork(): InvoiceWork {
  return { lines: [blankLine(1)], customerName: "", customerContact: "", dueAt: "", taxRate: "0", invoiceDiscount: "", notes: "", uncertain: false, savedDraftId: null };
}

export function hasUnsavedInvoice(work: InvoiceWork): boolean {
  if (work.savedDraftId) return false;
  return Boolean(
    work.uncertain || work.customerName || work.customerContact || work.dueAt || work.taxRate !== "0" ||
    work.invoiceDiscount || work.notes || work.lines.length !== 1 ||
    work.lines.some(line => line.description || line.quantity !== "1" || line.unitPrice || line.discount),
  );
}

export const POS_MAX_ITEMS = 50;
export const POS_MAX_QUANTITY = 1000;

export interface CartItem {
  key: string;
  productId: string | null;
  name: string;
  priceMinor: string;
  quantity: number;
}

export interface CartWork {
  items: CartItem[];
  checkoutPending: boolean;
}

export function blankCartWork(): CartWork {
  return { items: [], checkoutPending: false };
}

export const CART_STORAGE_PREFIX = "sottolink.cart.v1:";

export function cartStorageKey(scope: string): string {
  return CART_STORAGE_PREFIX + scope;
}

/** Treat browser storage as untrusted draft data. Server still authorizes and validates checkout. */
export function parseStoredCart(raw: string | null): CartWork {
  if (!raw || raw.length > 32_000) return blankCartWork();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return blankCartWork();
    const work = value as Partial<CartWork>;
    if (!Array.isArray(work.items) || work.items.length > POS_MAX_ITEMS || typeof work.checkoutPending !== "boolean") return blankCartWork();
    const keys = new Set<string>();
    const items: CartItem[] = [];
    for (const entry of work.items) {
      if (!entry || typeof entry !== "object" || typeof entry.key !== "string" || entry.key.length > 128 || !entry.key ||
        keys.has(entry.key) || !(entry.productId === null || (typeof entry.productId === "string" && Boolean(entry.productId) && entry.productId.length <= 128)) ||
        typeof entry.name !== "string" || !entry.name.trim() || entry.name.length > 120 ||
        typeof entry.priceMinor !== "string" || !/^(0|[1-9]\d{0,38})$/.test(entry.priceMinor) ||
        !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > POS_MAX_QUANTITY ||
        (entry.productId === null && (entry.name !== "Custom sale" || entry.priceMinor === "0"))) return blankCartWork();
      keys.add(entry.key);
      items.push({ key: entry.key, productId: entry.productId, name: entry.name, priceMinor: entry.priceMinor, quantity: entry.quantity });
    }
    return { items, checkoutPending: work.checkoutPending };
  } catch {
    return blankCartWork();
  }
}

export interface CartProduct {
  id: string;
  name: string;
  sku?: string | null;
  active: boolean;
  priceMinor: string;
}

export function productMatches(product: CartProduct, query: string): boolean {
  const q = query.trim().toLowerCase();
  return product.active && (product.name.toLowerCase().includes(q) || Boolean(product.sku?.toLowerCase().includes(q)));
}

export function staleCartItems(cart: CartItem[], products: CartProduct[]): CartItem[] {
  const lookup = new Map(products.map(product => [product.id, product]));
  return cart.filter(item => {
    if (item.productId === null) return false;
    const current = lookup.get(item.productId);
    return !current || !current.active || current.priceMinor !== item.priceMinor || current.name !== item.name;
  });
}
