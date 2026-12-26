"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Money, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend, formatGhs, parseAmountToMinor } from "@/lib/client";

interface Product {
  id: string;
  name: string;
  priceMinor: string;
  active: boolean;
}

interface CartItem {
  key: string;
  name: string;
  priceMinor: string;
  quantity: number;
}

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
  const [products, setProducts] = useState(initialProducts);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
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
    () => products.filter((p) => p.active && p.name.toLowerCase().includes(query.trim().toLowerCase())),
    [products, query],
  );
  const cartTotal = cart.reduce((sum, item) => sum + BigInt(item.priceMinor) * BigInt(item.quantity), 0n);

  function addProduct(product: Product) {
    if (!product.active) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.name === product.name && i.priceMinor === product.priceMinor);
      if (existing) {
        return prev.map((i) => (i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { key: `${product.id}-${Date.now()}`, name: product.name, priceMinor: product.priceMinor, quantity: 1 }];
    });
  }

  function addQuickAmount() {
    const minor = parseAmountToMinor(quickAmount, 2);
    if (!minor || BigInt(minor) <= 0n) {
      setError("Enter an amount like 25 or 25.50");
      return;
    }
    setError(null);
    setCart((prev) => [...prev, { key: `custom-${Date.now()}`, name: "Custom sale", priceMinor: minor, quantity: 1 }]);
    setQuickAmount("");
  }

  function keypad(key: string) {
    if (key === "C") return setQuickAmount("");
    if (key === "." && quickAmount.includes(".")) return;
    if (quickAmount.length >= 10) return;
    setQuickAmount((prev) => prev + key);
  }

  async function startShift() {
    setError(null);
    setBusy("start");
    try {
      const result = await apiSend<{ shift: { id: string; openedAt: string } }>("/api/shifts", "POST", {
        storeId: "current",
        openingFloatMinor: parseAmountToMinor(floatInput, 2) ?? "0",
      });
      setShift({ id: result.shift.id, openedAt: result.shift.openedAt, confirmedMinor: "0", paymentsCount: 0 });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start the shift.");
    } finally {
      setBusy(null);
    }
  }

  async function endShift() {
    if (!shift) return;
    setError(null);
    setBusy("end");
    try {
      await apiSend(`/api/shifts/${shift.id}/end`, "POST", {
        closingCountedMinor: parseAmountToMinor(countedInput || "0", 2) ?? "0",
      });
      setShift(null);
      setNotice("Shift closed. Totals are reconciled to verified ledger events.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not end the shift.");
    } finally {
      setBusy(null);
    }
  }

  async function takePayment() {
    setError(null);
    setNotice(null);
    if (!online) {
      setError("You are offline. Drafts are allowed, but payment confirmation requires network evidence.");
      return;
    }
    if (cart.length === 0) {
      setError("Add an item or a custom amount first.");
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
      setCheckout({ ...result, invoice: { ...result.invoice, publicUrl: new URL(result.payPath, window.location.origin).href } });
      setCart([]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the checkout.");
    } finally {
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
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
          <h2 className="text-base font-semibold">Quick amount</h2>
          <p className="mt-1 text-[13px] text-muted">Enter a custom GHS amount or use the keypad.</p>
          <div className="mt-2 flex items-center gap-2">
            <input aria-label="Quick amount in GHS" className={inputClass} inputMode="decimal" value={quickAmount} onChange={(e) => setQuickAmount(e.target.value)} placeholder="0.00" />
            <Button variant="secondary" onClick={addQuickAmount}>Add</Button>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "C"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => keypad(k)}
                className="sl-control min-h-[48px] rounded-ctl border border-line bg-gradient-to-b from-white to-cloud/50 text-lg font-medium text-ink hover:bg-canvas active:bg-accent/10"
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Products</h2>
            <input
              aria-label="Search products"
              className={inputClass + " sm:w-56"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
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
                  className="sl-control flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-line bg-gradient-to-br from-white to-cloud/45 px-3 text-left hover:border-accent/40 focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-cloud text-accent"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z M4 8l8 4 8-4M12 12v8"/></svg></span>{p.name}</span>
                  <Money amount={p.priceMinor} decimals={2} code="GHS" />
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col p-4" tone="cloud">
          <h2 className="text-base font-semibold">Cart</h2>
          {cart.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Cart is empty.</p>
          ) : (
            <ul className="mt-2 flex-1 space-y-2">
              {cart.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="text-[12px] text-muted">
                      <Money amount={item.priceMinor} decimals={2} code="GHS" /> × {item.quantity}
                    </span>
                  </span>
                  <span className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name}`}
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
                      aria-label={`Increase ${item.name}`}
                      className="sl-control h-11 w-11 rounded-ctl border border-line bg-surface text-ink hover:bg-cloud"
                      onClick={() => setCart((prev) => prev.map((i) => (i.key === item.key ? { ...i, quantity: i.quantity + 1 } : i)))}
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
            <Button className="mt-3 w-full" onClick={takePayment} disabled={!online || !contractConfigured || busy !== null || cart.length === 0}>
              {busy === "checkout" ? "Creating checkout…" : "Take payment"}
            </Button>
            {cart.length > 0 ? (
              <button type="button" onClick={() => setCart([])} className="sl-control mt-2 min-h-11 w-full rounded-ctl text-[13px] text-muted underline underline-offset-2 hover:bg-cloud">
                Clear cart
              </button>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
