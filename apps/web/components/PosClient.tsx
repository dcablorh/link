"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Money, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend, formatGhs, parseAmountToMinor } from "@/lib/client";

import { useWorkspaceWork } from "./WorkspaceWork";
import { blankCartWork, POS_MAX_ITEMS, POS_MAX_QUANTITY, productMatches, staleCartItems, type CartItem, type CartProduct } from "@/lib/work-drafts";
type Product = CartProduct;

interface ShiftInfo {
  id: string;
  openedAt: string;
  confirmedMinor: string;
  paymentsCount: number;
}

interface CheckoutResult {
  invoice: {
    id: string;
    publicToken: string;
    invoiceSeq: string;
    totalMinor: string;
    localDecimals: number;
    localCurrency: string;
    assetCode: string;
    publicUrl: string;
  };
  quote: {
    assetAmountMinor: string;
    assetDecimals: number;
    assetCode: string;
    expiresAtMs: number;
  };
  payPath: string;
}

export function PosClient({
  products: initialProducts,
  shift: initialShift,
  contractConfigured,
}: {
  products: Product[];
  shift: ShiftInfo | null;
  contractConfigured: boolean;
}) {
  const products = initialProducts;
  const { cart: work, updateCart, cartReady, cartStored, sessionCurrent, posBusy, startPos, finishPos } = useWorkspaceWork();
  const [query, setQuery] = useState("");
  const cart = work.items;
  const setCart = (update: (items: CartItem[]) => CartItem[]) => updateCart(prev => prev.checkoutPending ? prev : ({ ...prev, items: update(prev.items) }));
  const checkoutLock = useRef(false);
  const actionLock = useRef(false);
  const [quickAmount, setQuickAmount] = useState("");
  const [shift, setShift] = useState(initialShift);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [online, setOnline] = useState(true);
  const [checkoutPaid, setCheckoutPaid] = useState(false);
  const [paidReceipts, setPaidReceipts] = useState<Array<{
    publicToken: string;
    amountMinor: string;
    txHash: string;
  }>>([]);
  const [floatInput, setFloatInput] = useState("0");
  const [countedInput, setCountedInput] = useState("");

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (!checkout) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/pay/${checkout.invoice.publicToken}/status`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        const receipts = data.receipts ?? [];
        setPaidReceipts(receipts);
        setCheckoutPaid(data.invoice?.status === "paid");
        if (data.invoice?.status === "paid") {
          setNotice("Payment confirmed on the ledger.");
        }
      } catch {
        // Offline: UI never claims confirmation without ledger evidence.
      }
    };
    void poll();
    const timer = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [checkout]);

  const filtered = useMemo(
    () => products.filter(p => productMatches(p, query)),
    [products, query],
  );
  const cartTotal = cart.reduce((sum, item) => sum + BigInt(item.priceMinor) * BigInt(item.quantity), 0n);

  const stale = staleCartItems(cart, products);
  const editDisabled = !cartReady || posBusy || work.checkoutPending || busy !== null;
  const newKey = () => typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `line-${Date.now()}-${Math.random()}`;
  function addProduct(product: Product) {
    if (!product.active || editDisabled || !sessionCurrent()) return;
    setError(null);
    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id && i.priceMinor === product.priceMinor && i.name === product.name);
      if (existing) {
        if (existing.quantity >= POS_MAX_QUANTITY) { setError("A cart line can have at most 1,000 units."); return prev; }
        return prev.map(i => i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i);
      }
      if (prev.length >= POS_MAX_ITEMS) { setError("A cart can have at most 50 line items."); return prev; }
      return [...prev, { key: newKey(), productId: product.id, name: product.name, priceMinor: product.priceMinor, quantity: 1 }];
    });
  }

  function addQuickAmount() {
    if (editDisabled || !sessionCurrent()) return;
    const minor = parseAmountToMinor(quickAmount, 2);
    if (!minor || BigInt(minor) <= 0n) { setError("Enter an amount like 25 or 25.50"); return; }
    if (cart.length >= POS_MAX_ITEMS) { setError("A cart can have at most 50 line items."); return; }
    setError(null);
    setCart(prev => prev.length >= POS_MAX_ITEMS ? prev : [...prev, { key: newKey(), productId: null, name: "Custom sale", priceMinor: minor, quantity: 1 }]);
    setQuickAmount("");
  }

  function clearQuickAmountError() {
    setError(prev => prev === "Enter an amount like 25 or 25.50" ? null : prev);
  }

  function keypad(key: string) {
    if (editDisabled) return;
    clearQuickAmountError();
    if (key === "C") return setQuickAmount("");
    setQuickAmount(prev => {
      if (key === "." && prev.includes(".") || prev.length >= 10) return prev;
      return prev + key;
    });
  }

  async function startShift() {
    if (posBusy || actionLock.current || checkoutLock.current || !sessionCurrent()) return;
    const opening = parseAmountToMinor(floatInput, 2);
    if (opening === null) { setError("Enter a valid opening float (GHS)."); return; }
    actionLock.current = true;
    setError(null);
    setBusy("start");
    try {
      const result = await apiSend<{ shift: { id: string; openedAt: string } }>("/api/shifts", "POST", {
        storeId: "current",
        openingFloatMinor: opening,
      });
      setShift({ id: result.shift.id, openedAt: result.shift.openedAt, confirmedMinor: "0", paymentsCount: 0 });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start the shift.");
    } finally {
      actionLock.current = false;
      setBusy(null);
    }
  }

  async function endShift() {
    if (!shift || posBusy || actionLock.current || checkoutLock.current || !sessionCurrent()) return;
    const counted = parseAmountToMinor(countedInput || "0", 2);
    if (counted === null) { setError("Enter a valid cash counted amount (GHS)."); return; }
    actionLock.current = true;
    setError(null);
    setBusy("end");
    try {
      await apiSend(`/api/shifts/${shift.id}/end`, "POST", {
        closingCountedMinor: counted,
      });
      setShift(null);
      setNotice("Shift closed. Totals are reconciled to verified ledger events.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not end the shift.");
    } finally {
      actionLock.current = false;
      setBusy(null);
    }
  }

  async function takePayment() {
    if (checkoutLock.current || actionLock.current || editDisabled || !sessionCurrent()) return;
    setError(null);
    setNotice(null);
    if (!online) { setError("You are offline. Payment confirmation requires network evidence."); return; }
    if (!contractConfigured || stale.length > 0 || cart.length === 0 || cartTotal <= 0n) { setError("Review the cart and routing configuration first."); return; }
    if (!startPos()) return;
    checkoutLock.current = true;
    // Record the pending marker before network submission, so refresh/re-entry
    // cannot silently start a second checkout after an ambiguous response.
    if (!updateCart(prev => ({ ...prev, checkoutPending: true }))) {
      updateCart(prev => ({ ...prev, checkoutPending: false }));
      checkoutLock.current = false;
      finishPos();
      setError("Could not save checkout recovery information. Enable tab storage before continuing.");
      return;
    }
    setBusy("checkout");
    setPaidReceipts([]);
    setCheckoutPaid(false);
    try {
      const result = await apiSend<CheckoutResult>("/api/pos/checkout", "POST", {
        items: cart.map((i) => ({ name: i.name, priceMinor: i.priceMinor, quantity: i.quantity })),
        discountMinor: "0",
        taxRateBps: 0,
      });
      if (!sessionCurrent()) return;
      updateCart(() => blankCartWork());
      setCheckout({ ...result, invoice: { ...result.invoice, publicUrl: new URL(result.payPath, window.location.origin).href } });
    } catch (err) {
      // The API creates a draft before it publishes and obtains the quote.
      // Even an error response can therefore leave an invoice behind. Keep the
      // pending marker until a merchant checks history and explicitly resumes.
      setError(err instanceof ApiError ? err.message : "Could not confirm the checkout.");
    } finally {
      checkoutLock.current = false;
      finishPos();
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={online ? "success" : "danger"}>{online ? "Online" : "Offline"}</Badge>
        {!online ? (
          <span className="text-[13px] text-muted">
            You can build a cart, but payments cannot be confirmed until the connection returns.
          </span>
        ) : null}
        {!contractConfigured ? <Badge tone="warning">Routing contract not configured</Badge> : null}
      </div>

      {error ? <Notice tone="danger">{error}</Notice> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {!cartStored ? <Notice tone="warning">The cart stays in this workspace, but browser storage is unavailable. Refreshing or closing this tab may discard it; checkout requires recovery storage.</Notice> : null}
      {work.checkoutPending && !posBusy && busy !== "checkout" ? <div className="space-y-2"><Notice tone="warning">A previous checkout may already exist. Check invoices before trying another checkout.</Notice><div className="flex flex-wrap gap-2"><Link href="/invoices" className="inline-flex min-h-11 items-center px-3 font-semibold text-accent underline">Check invoices</Link><Button variant="secondary" onClick={() => { updateCart(prev => ({ ...prev, checkoutPending: false })); setError(null); }}>I checked; resume cart</Button></div></div> : null}
      {stale.length > 0 ? <Notice tone="warning">Some catalog prices or products changed. Remove outdated items and add them again before taking a payment.</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Shift</h2>
            {shift ? (
              <span className="text-[13px] text-muted">
                Open since {new Date(shift.openedAt).toLocaleTimeString()} · confirmed{" "}
                <Money amount={shift.confirmedMinor} decimals={7} />
              </span>
            ) : (
              <span className="text-[13px] text-muted">No open shift</span>
            )}
          </div>
          {shift ? (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="counted" className="mb-1 block text-[13px] font-medium">Cash counted (GHS)</label>
                <input id="counted" className={inputClass + " w-40"} inputMode="decimal" value={countedInput} onChange={(e) => setCountedInput(e.target.value)} placeholder="0.00" />
              </div>
              <Button variant="secondary" onClick={endShift} disabled={busy !== null}>
                {busy === "end" ? "Closing…" : "End shift"}
              </Button>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="float" className="mb-1 block text-[13px] font-medium">Opening float (GHS)</label>
                <input id="float" className={inputClass + " w-40"} inputMode="decimal" value={floatInput} onChange={(e) => setFloatInput(e.target.value)} />
              </div>
              <Button onClick={startShift} disabled={busy !== null}>
                {busy === "start" ? "Starting…" : "Start shift"}
              </Button>
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Products</h2>
            <input
              aria-label="Search products"
              className={inputClass + " sm:w-56"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or SKU…"
            />
          </div>
          {filtered.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No products match. You can still take a custom amount.</p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProduct(p)}
                  disabled={editDisabled}
                  className="product-tile sl-control flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-line bg-surface px-3 text-left hover:border-accent/40 focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-cloud text-accent"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z M4 8l8 4 8-4M12 12v8"/></svg></span><span>{p.name}{p.sku ? <span className="block text-xs text-muted">{p.sku}</span> : null}</span></span>
                  <Money amount={p.priceMinor} decimals={2} code="GHS" />
                </button>
              ))}
            </div>
          )}
        </Card>

        </div>
        <Card className="p-4">
          <h2 className="text-base font-semibold">Quick amount</h2>
          <p className="mt-1 text-[13px] text-muted">Enter a custom GHS amount or use the keypad.</p>
          <div className="mt-2 flex items-center gap-2">
            <input aria-label="Quick amount in GHS" className={inputClass} inputMode="decimal" disabled={editDisabled} value={quickAmount} onChange={(e) => { clearQuickAmountError(); setQuickAmount(e.target.value); }} placeholder="0.00" />
            <Button variant="secondary" onClick={addQuickAmount} disabled={editDisabled}>Add</Button>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "C"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => keypad(k)}
                disabled={editDisabled}
                className="sl-control min-h-[48px] rounded-ctl border border-line bg-surface text-lg font-medium text-ink hover:bg-canvas active:bg-accent/10"
              >
                {k}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {checkout ? (
        <Card className="border-accent/30 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Take payment</h2>
              <p className="mt-1 text-[13px] text-muted">
                Ask the customer to send exactly{" "}
                <span className="font-semibold text-ink">
                  <Money amount={checkout.quote.assetAmountMinor} decimals={checkout.quote.assetDecimals} code={checkout.quote.assetCode} />
                </span>{" "}
                using the QR or link. Confirmation appears only after a finalized ledger event.
              </p>
              <p className="mt-2 text-[13px] text-muted">
                <Link href={checkout.payPath} className="font-medium text-accent underline underline-offset-2" target="_blank">
                  Open checkout page
                </Link>{" "}
                · Invoice {checkout.invoice.publicToken.slice(5, 12)}
              </p>
              <div className="mt-3 max-w-md rounded-ctl bg-canvas p-3">
                <p className="break-all font-mono text-[12px]">{checkout.invoice.publicUrl}</p>

              </div>
            </div>
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/qr?text=${encodeURIComponent(checkout.invoice.publicUrl)}`}
                alt="Payment QR code"
                className="h-[200px] w-[200px] rounded-ctl border border-line"
              />
            </div>
          </div>
          {paidReceipts.length > 0 ? (
            <div className="mt-4 space-y-2">
              <Notice tone={checkoutPaid ? "success" : "warning"}>{checkoutPaid ? "Payment confirmed on the ledger." : "A partial payment was confirmed. The invoice still has a balance."}</Notice>
              {paidReceipts.map((r) => (
                <Link key={r.publicToken} href={`/receipt/${r.publicToken}`} className="block text-sm font-medium text-accent underline underline-offset-2">
                  View receipt (<Money amount={r.amountMinor} decimals={checkout.quote.assetDecimals} code={checkout.quote.assetCode} />)
                </Link>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCheckout(null);
                  setPaidReceipts([]);
                  setNotice(null);
                }}
              >
                New sale
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}

      <div className="pos-cart">
        <Card className="flex flex-col p-4" tone="cloud">
          <h2 className="text-base font-semibold">Cart</h2>
          {cart.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Cart is empty.</p>
          ) : (
            <ul className="mt-2 flex-1 space-y-2">
              {cart.map((item, index) => (
                <li key={item.key} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{item.name}</span>
                    {stale.some(entry => entry.key === item.key) ? <span className="block text-xs text-danger">Outdated — remove and add again</span> : null}
                    <span className="text-[12px] text-muted">
                      <Money amount={item.priceMinor} decimals={2} code="GHS" /> × {item.quantity}
                    </span>
                  </span>
                  <span className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name}, ${formatGhs(item.priceMinor)} GHS, line ${index + 1}`}
                      disabled={editDisabled}
                      className="sl-control h-11 w-11 rounded-ctl border border-line bg-surface text-ink hover:bg-cloud"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((i) => (i.key === item.key ? { ...i, quantity: Math.max(0, i.quantity - 1) } : i)).filter((i) => i.quantity > 0),
                        )
                      }
                    >
                      −
                    </button>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name}, ${formatGhs(item.priceMinor)} GHS, line ${index + 1}`}
                      disabled={editDisabled || item.quantity >= POS_MAX_QUANTITY}
                      className="sl-control h-11 w-11 rounded-ctl border border-line bg-surface text-ink hover:bg-cloud"
                      onClick={() => setCart((prev) => prev.map((i) => (i.key === item.key ? { ...i, quantity: Math.min(POS_MAX_QUANTITY, i.quantity + 1) } : i)))}
                    >
                      +
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-line pt-3">
            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatGhs(cartTotal.toString())} GHS</span>
            </div>
            <Button className="mt-3 w-full" onClick={takePayment} disabled={!online || !contractConfigured || editDisabled || !cartStored || stale.length > 0 || cart.length === 0 || cartTotal <= 0n}>
              {busy === "checkout" ? "Creating checkout…" : "Take payment"}
            </Button>
            {cart.length > 0 ? (
              <button type="button" disabled={editDisabled} onClick={() => setCart(() => [])} className="sl-control mt-2 min-h-11 w-full rounded-ctl text-[13px] text-muted underline underline-offset-2 hover:bg-cloud">
                Clear cart
              </button>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
