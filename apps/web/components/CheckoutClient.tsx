"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, Card, Money, Notice, formatMoney } from "@sottolink/ui";
import { ApiError } from "@/lib/client";
import type { InvoiceView, QuoteView } from "@/lib/view";
import { CopyButton } from "./CopyButton";
import { BrandMark, BrandIcon } from "./BrandIcon";
import { WalletPayment } from "./WalletPayment";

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
  const [now, setNow] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const payable = ["open", "partially_paid"].includes(invoice.status);
  const paid = invoice.status === "paid";

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/pay/${token}/status`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not check payment status.");
      const data = (await res.json()) as StatusResponse;
      setInvoice(data.invoice);
      if (data.quote) setQuote(data.quote);
      setReceipts(data.receipts);
      setNetworkError(false);
      if (data.serverTimeMs) setNow((prev) => Math.max(prev ?? 0, data.serverTimeMs));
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

  const expired = quote && now !== null ? now >= quote.expiresAtMs : false;
  const secondsLeft = quote && now !== null ? Math.max(0, Math.ceil((quote.expiresAtMs - now) / 1000)) : 0;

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
  return (
    <div className="mx-auto w-full max-w-4xl">
      <header className="hero-field mb-5 rounded-[28px] border border-white px-4 py-7 text-center shadow-[var(--shadow-preview)]">
        <BrandMark className="mx-auto mb-3 h-14 w-14"/>
        <h1 className="break-words text-[32px] font-semibold leading-tight tracking-[-0.03em]">{storeName}</h1>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[13px] text-muted">
          Invoice {invoice.publicToken.slice(5, 13)} · Ref #{invoice.invoiceSeq}
        </p>
      </header>

      {paid ? (
        <Card className="sl-feedback border-ok/30 bg-white p-6"><div className="mb-4 grid h-14 w-14 place-items-center rounded-[18px] bg-[#d9f2e3] text-ok"><BrandIcon name="check" className="h-8 w-8"/></div>
          <h2 role="status" className="text-lg font-semibold text-ok">Payment confirmed</h2>
          <p className="mt-1 text-sm text-muted">
            Verified on the ledger. Your receipt is ready.
          </p>
          <p className="mt-3 text-xs text-muted">Network: Stellar Testnet</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            <Money amount={invoice.receivedMinor} decimals={invoice.assetDecimals} code={invoice.assetCode} />
          </p>
          <div className="mt-4 space-y-2">
            {receipts.map((r) => (
              <Link
                key={r.publicToken}
                href={`/receipt/${r.publicToken}`}
                className="flex min-h-[44px] items-center justify-between rounded-ctl border border-line bg-surface px-3 text-sm font-medium text-accent hover:bg-cloud"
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
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-6">
          <Card className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-[13px] text-muted">Invoice total</p>
                <p className="text-3xl font-semibold tabular-nums">
                  {formatMoney(invoice.totalMinor, invoice.localDecimals)}
                  <span className="ml-1 text-base font-medium text-muted">{invoice.localCurrency}</span>
                </p>
              </div>
              {invoice.status === "partially_paid" ? <Badge tone="warning">Partially paid</Badge> : null}
            </div>
            {invoice.status === "partially_paid" && outstanding > 0n ? (
              <Notice tone="warning">
                Received {formatMoney(invoice.receivedMinor, invoice.assetDecimals)} {invoice.assetCode}. Remaining balance is {formatMoney(outstanding, invoice.assetDecimals)} {invoice.assetCode}.
              </Notice>
            ) : null}

            <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
              {invoice.lines.map((l) => (
                <li key={l.id} className="flex flex-wrap justify-between gap-3 py-2">
                  <span className="min-w-0 break-words">
                    {l.description} <span className="text-muted">× {l.quantity}</span>
                  </span>
                  <Money amount={l.netMinor} decimals={invoice.localDecimals} code={invoice.localCurrency} />
                </li>
              ))}
            </ul>

          </Card>

          <Card tone="cloud" className="space-y-5 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-[-0.04em]"><BrandIcon name="payments" className="h-6 w-6 text-accent"/> Pay on Stellar</h2>
            <p className="text-xs font-medium text-muted">Network: Stellar Testnet · No real funds</p>
            {quote ? (
              <div className="rounded-[18px] bg-surface p-4">
                <p className="text-[13px] text-muted">Quoted payment</p>
                <Money amount={quote.assetAmountMinor} decimals={quote.assetDecimals} code={quote.assetCode} className="text-2xl font-semibold" />
                <dl className="mt-3 space-y-2 text-[13px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Rate</dt>
                    <dd className="text-right tabular-nums">{quote.rateLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Rate source</dt>
                    <dd className="max-w-[65%] text-right">{quote.source}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Quote expires</dt>
                    <dd className={expired ? "font-medium text-danger" : "font-medium text-ok"}>
                      {now === null ? "Checking expiry…" : expired ? "Expired" : `In ${secondsLeft}s`}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <Notice tone="warning">A rate is needed to prepare payment.</Notice>
            )}

            {expired || !quote ? (
              <Button className="w-full" onClick={refreshQuote} disabled={refreshing || !wAddress || now === null}>
                {refreshing ? "Refreshing…" : "Get a current quote"}
              </Button>
            ) : null}

            {wAddress && quote && now !== null ? (
              <WalletPayment
                token={token}
                quote={quote}
                destination={wAddress}
                receiptHashes={receipts.map((receipt) => receipt.txHash)}
                refreshStatus={refreshStatus}
              />
            ) : null}

            {wAddress ? (
              <details className="rounded-ctl bg-surface px-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Asset and routing details</summary>
                <p className="break-all text-sm text-muted">{assetLabel}</p>
                <p className="mt-2 break-all font-mono text-xs" aria-label="Invoice routing address">{wAddress}</p>
                <div className="flex flex-wrap gap-2 pb-3 pt-2">
                  <CopyButton value={wAddress} label="Copy routing address" />
                  {quote && !expired && now !== null ? (
                    <CopyButton value={formatMoney(quote.assetAmountMinor, quote.assetDecimals)} label="Copy quote amount" />
                  ) : null}
                </div>
              </details>
            ) : (
              <Notice tone="danger">Payment routing is unavailable. Contact the merchant.</Notice>
            )}

            <Button variant="secondary" className="w-full" onClick={checkNow} disabled={checking}>
              {checking ? "Checking the ledger…" : "Check ledger status"}
            </Button>
            {error ? (
              <div className="mt-3">
                <Notice tone="danger">{error}</Notice>
              </div>
            ) : null}
          </Card>
          {networkError ? (
            <div className="md:col-span-2">
              <Notice tone="warning">Connection problem while checking status. We will retry automatically.</Notice>
            </div>
          ) : null}
        </div>
      )}

      <p className="mt-5 text-center text-[12px] text-muted">
        Payments settle in {invoice.assetCode}. The GHS price is a local estimate, not fiat settlement.
      </p>
    </div>
  );
}
