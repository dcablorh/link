"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Money, Notice, formatMoney } from "@sottolink/ui";
import { ApiError } from "@/lib/client";
import type { InvoiceView, QuoteView } from "@/lib/view";
import { CopyButton } from "./CopyButton";

interface ReceiptLite {
  publicToken: string;
  amountMinor: string;
  txHash: string;
  ledgerSequence: string;
}

interface StatusResponse {
  invoice: InvoiceView;
  quote: QuoteView | null;
  receipts: ReceiptLite[];
  serverTimeMs: number;
}

export function CheckoutClient({
  token,
  initialInvoice,
  initialQuote,
  initialReceipts,
  wAddress,
  storeName,
  assetLabel,
}: {
  token: string;
  initialInvoice: InvoiceView;
  initialQuote: QuoteView | null;
  initialReceipts: ReceiptLite[];
  wAddress: string | null;
  storeName: string;
  assetLabel: string;
}) {
  const [invoice, setInvoice] = useState(initialInvoice);
  const [quote, setQuote] = useState(initialQuote);
  const [receipts, setReceipts] = useState(initialReceipts);
  const [now, setNow] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const payable = ["open", "partially_paid", "expired"].includes(invoice.status);
  const paid = invoice.status === "paid";

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/pay/${token}/status`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as StatusResponse;
      setInvoice(data.invoice);
      if (data.quote) setQuote(data.quote);
      setReceipts(data.receipts);
      setNetworkError(false);
      if (data.serverTimeMs) setNow((prev) => Math.max(prev, data.serverTimeMs));
    } catch {
      setNetworkError(true);
    }
  }, [token]);

  useEffect(() => {
    if (!payable) return;
    const timer = setInterval(() => {
      void refreshStatus();
    }, 4000);
    return () => clearInterval(timer);
  }, [payable, refreshStatus]);

  const expired = quote ? now >= quote.expiresAtMs : false;
  const secondsLeft = quote ? Math.max(0, Math.ceil((quote.expiresAtMs - now) / 1000)) : 0;

  async function refreshQuote() {
    setError(null);
    setRefreshing(true);
    try {
      const res = await fetch(`/api/pay/${token}/quote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ consentToRefresh: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not refresh the rate");
      } else {
        setQuote(data.quote as QuoteView);
        void refreshStatus();
      }
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setRefreshing(false);
    }
  }

  async function checkNow() {
    setChecking(true);
    setError(null);
    await refreshStatus();
    setChecking(false);
  }

  const outstanding = invoice.outstandingAssetMinor ? BigInt(invoice.outstandingAssetMinor) : 0n;
  const payableAmount = useMemo(() => {
    if (!quote) return "0";
    if (invoice.expectedAssetMinor === null) return quote.assetAmountMinor;
    return quote.assetAmountMinor;
  }, [quote, invoice.expectedAssetMinor]);

  const paymentUri = useMemo(() => {
    if (!wAddress || !quote || expired) return null;
    const params = new URLSearchParams({
      destination: wAddress,
      amount: formatMoney(quote.assetAmountMinor, quote.assetDecimals),
      asset_code: quote.assetCode,
    });
    return `web+stellar:pay?${params.toString()}`;
  }, [wAddress, quote, expired]);

  return (
    <div className="mx-auto w-full max-w-lg">
      <header className="mb-4 text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-card bg-accent text-lg font-bold text-white">
          {storeName.slice(0, 1)}
        </div>
        <h1 className="text-xl font-semibold">{storeName}</h1>
        <p className="mt-1 flex items-center justify-center gap-2 text-[13px] text-muted">
          Invoice {invoice.publicToken.slice(5, 13)} · Ref #{invoice.invoiceSeq}
          <Badge tone="warning">Stellar Testnet</Badge>
        </p>
      </header>

      {paid ? (
        <Card className="border-ok/30 bg-ok/5 p-5">
          <h2 className="text-lg font-semibold text-ok">Payment confirmed</h2>
          <p className="mt-1 text-sm text-muted">
            Verified on the Stellar testnet ledger. Your receipt is ready.
          </p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">
            <Money amount={invoice.receivedMinor} decimals={invoice.assetDecimals} code={invoice.assetCode} />
          </p>
          <div className="mt-4 space-y-2">
            {receipts.map((r) => (
              <Link
                key={r.publicToken}
                href={`/receipt/${r.publicToken}`}
                className="flex min-h-[44px] items-center justify-between rounded-ctl border border-line bg-surface px-3 text-sm font-medium text-accent hover:bg-canvas"
              >
                <span>View receipt</span>
                <span className="font-mono text-[12px] text-muted">{r.txHash.slice(0, 12)}…</span>
              </Link>
            ))}
          </div>
        </Card>
      ) : !payable ? (
        <Card className="p-5">
          <h2 className="text-lg font-semibold">This invoice is {invoice.status.replace("_", " ")}</h2>
          <p className="mt-1 text-sm text-muted">
            It can no longer accept payments. Please contact {storeName} if you believe this is a mistake.
          </p>
        </Card>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="text-[13px] text-muted">Amount due</p>
                <p className="text-3xl font-semibold tabular-nums">
                  {formatMoney(invoice.totalMinor, invoice.localDecimals)}
                  <span className="ml-1 text-base font-medium text-muted">{invoice.localCurrency}</span>
                </p>
              </div>
              {invoice.status === "partially_paid" ? <Badge tone="warning">Partially paid</Badge> : null}
            </div>
            {invoice.status === "partially_paid" && outstanding > 0n ? (
              <Notice tone="warning">
                Part received: {formatMoney(invoice.receivedMinor, invoice.assetDecimals)} {invoice.assetCode}. The quote below covers the remaining balance.
              </Notice>
            ) : null}

            <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
              {invoice.lines.map((l) => (
                <li key={l.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {l.description} <span className="text-muted">× {l.quantity}</span>
                  </span>
                  <Money amount={l.netMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} />
                </li>
              ))}
            </ul>

            <div className="mt-4">
              {quote ? (
                <div>
                  <p className="text-[13px] text-muted">Send exactly</p>
                  <p className="text-3xl font-semibold tabular-nums">
                    {formatMoney(payableAmount, quote.assetDecimals)}
                    <span className="ml-1 text-base font-medium text-muted">{quote.assetCode}</span>
                  </p>
                  <dl className="mt-3 space-y-1 text-[13px]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Rate</dt>
                      <dd className="tabular-nums">{quote.rateLabel}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Rate source</dt>
                      <dd className="max-w-[65%] text-right">{quote.source}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Quote</dt>
                      <dd className={expired ? "font-medium text-danger" : "font-medium text-ok"}>
                        {expired ? "Expired — refresh needed" : `Locked for ${secondsLeft}s`}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted">Network / asset</dt>
                      <dd className="max-w-[65%] text-right break-all">{assetLabel}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="text-sm text-muted">Preparing your quote…</p>
              )}
            </div>

            {expired ? (
              <div className="mt-4 space-y-2">
                <Notice tone="warning">The exchange-rate quote expired. Refresh it to lock the current rate before paying.</Notice>
                <Button className="w-full" onClick={refreshQuote} disabled={refreshing}>
                  {refreshing ? "Refreshing…" : "Refresh rate and continue"}
                </Button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {wAddress ? (
                  <div>
                    <p className="mb-1 text-[13px] font-medium">Invoice routing address (CAP-84 W address)</p>
                    <p className="break-all rounded-ctl bg-canvas p-2 font-mono text-[12px]">{wAddress}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <CopyButton value={wAddress} label="Copy address" />
                      {quote ? (
                        <CopyButton value={formatMoney(payableAmount, quote.assetDecimals)} label="Copy amount" />
                      ) : null}
                      {paymentUri ? (
                        <a
                          href={paymentUri}
                          className="inline-flex min-h-[36px] items-center rounded-ctl border border-line bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas"
                        >
                          Open wallet link
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <Notice tone="danger">
                    Payment routing is not configured for this invoice. Contact the merchant.
                  </Notice>
                )}
                <ol className="list-decimal space-y-1 pl-5 text-[13px] text-muted">
                  <li>Open your Stellar wallet on testnet and send the exact {quote?.assetCode ?? ""} amount to the W address above.</li>
                  <li>Do not edit the address — it contains your invoice reference.</li>
                  <li>Keep this page open. Confirmation appears only after the ledger finalizes the payment.</li>
                </ol>
                <Button variant="secondary" className="w-full" onClick={checkNow} disabled={checking}>
                  {checking ? "Checking the ledger…" : "I've sent it — check status"}
                </Button>
              </div>
            )}
            {error ? (
              <div className="mt-3">
                <Notice tone="danger">{error}</Notice>
              </div>
            ) : null}
          </Card>
          {networkError ? (
            <div className="mt-3">
              <Notice tone="warning">Connection problem while checking status. We will retry automatically.</Notice>
            </div>
          ) : null}
        </>
      )}

      <p className="mt-5 text-center text-[12px] text-muted">
        Payments are settled in {invoice.assetCode} on Stellar testnet. The GHS price is a local estimate, not fiat settlement.
      </p>
    </div>
  );
}
