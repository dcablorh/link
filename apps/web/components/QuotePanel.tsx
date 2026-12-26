"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice, formatMoney } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";
import type { QuoteView } from "@/lib/view";

export function QuotePanel({
  invoiceId,
  quote: initialQuote,
  payable,
  canWrite,
}: {
  invoiceId: string;
  quote: QuoteView | null;
  payable: boolean;
  canWrite: boolean;
}) {
  const router = useRouter();
  const [quote, setQuote] = useState<QuoteView | null>(initialQuote);
  const [now, setNow] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => setQuote(initialQuote), [initialQuote]);

  async function refresh() {
    setError(null);
    setBusy(true);
    try {
      const result = await apiSend<{ quote: QuoteView }>(`/api/invoices/${invoiceId}/quote`, "POST", {
        consentToRefresh: true,
      });
      setQuote(result.quote);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not refresh the quote.");
    } finally {
      setBusy(false);
    }
  }

  if (!payable) {
    return (
      <p className="text-sm text-muted">
        {quote ? "This invoice no longer accepts a new quote." : "No payment quote yet."}
      </p>
    );
  }

  const remaining = quote && now !== null ? Math.max(0, Math.ceil((quote.expiresAtMs - now) / 1000)) : 0;
  const expired = quote && now !== null ? now >= quote.expiresAtMs : false;

  return (
    <div className="space-y-3">
      {quote ? (
        <>
          <div>
            <p className="text-[13px] text-muted">Customer pays</p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMoney(quote.assetAmountMinor, quote.assetDecimals)}
              <span className="ml-1 text-sm font-medium text-muted">{quote.assetCode}</span>
            </p>
          </div>
          <dl className="space-y-1 text-[13px]">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Rate</dt>
              <dd className="tabular-nums">{quote.rateLabel}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Fee</dt>
              <dd className="tabular-nums">{quote.feeBps / 100}%</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Rate source</dt>
              <dd className="max-w-[60%] text-right">{quote.source}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Quote status</dt>
              <dd className={expired ? "font-medium text-danger" : "font-medium text-ok"}>
                {now === null ? "Checking expiry…" : expired ? "Expired" : `Expires in ${remaining}s`}
              </dd>
            </div>
          </dl>
        </>
      ) : (
        <p className="text-sm text-muted">No quote has been created for this invoice yet.</p>
      )}
      {canWrite ? (
        <Button variant="secondary" size="sm" onClick={refresh} disabled={busy || now === null || !quote || !expired}>
          {busy ? "Refreshing…" : "Refresh quote (customer consent)"}
        </Button>
      ) : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
