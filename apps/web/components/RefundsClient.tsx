"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Money, Notice, StatusBadge, inputClass, formatMoney } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";
import { CopyButton } from "./CopyButton";
import { isRefundAddress, validateRefundAmount } from "@/lib/refund-validation";

interface PaymentOption {
  id: string;
  invoiceId: string;
  invoiceLabel: string;
  appliedMinor: string;
  remainingMinor: string;
  txHash: string;
  assetCode: string;
  assetIssuer: string | null;
}

interface RefundItem {
  id: string;
  invoiceId: string;
  ledgerEventId: string;
  amountMinor: string;
  destination: string;
  assetCode: string;
  assetIssuer: string | null;
  reason: string;
  status: string;
  txHash: string | null;
  createdAt: string;
  requestedBy: string;
}

export function RefundsClient({
  role,
  canRequest,
  payments,
  refunds,
  assetDecimals,
  payoutEnabled,
}: {
  role: string;
  canRequest: boolean;
  payments: PaymentOption[];
  refunds: RefundItem[];
  assetDecimals: number;
  payoutEnabled: boolean;
}) {
  const router = useRouter();
  const [paymentId, setPaymentId] = useState(payments[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [review, setReview] = useState<{id: string; action: "approve" | "reject" | "payout"} | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const selected = payments.find((p) => p.id === paymentId);
  const addressError = isRefundAddress(destination) ? null : "Enter a valid Stellar address starting with G or M.";
  const amountCheck = selected ? validateRefundAmount(amount, assetDecimals, selected.assetCode, selected.remainingMinor) : null;
  const invalidRequest = !selected || !amountCheck || !!amountCheck.error || !!addressError || reason.trim().length < 3 || BigInt(selected.remainingMinor) <= 0n;

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!canRequest || busy) return;
    if (!selected) return setError("Select a verified payment to refund against.");
    const checked = validateRefundAmount(amount, assetDecimals, selected.assetCode, selected.remainingMinor);
    const minor = checked.minor;
    if (!minor || checked.error) return setError(checked.error ?? `Enter a valid ${selected.assetCode} amount.`);
    if (addressError) return setError(addressError);
    if (reason.trim().length < 3) return setError("Add a refund reason.");
    setBusy("request");
    try {
      await apiSend("/api/refunds", "POST", {
        invoiceId: selected.invoiceId,
        paymentId: selected.id,
        amountMinor: minor,
        destination: destination.trim(),
        assetCode: selected.assetCode,
        assetIssuer: selected.assetIssuer ?? undefined,
        reason,
      });
      setAmount("");
      setReason("");
      setNotice("Refund requested. An owner must approve it before any funds move.");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not request the refund.");
    } finally {
      setBusy(null);
    }
  }

  async function act(refundId: string, action: "approve" | "reject" | "payout") {
    setError(null);
    setNotice(null);
    setBusy(`${action}:${refundId}`);
    try {
      const result = await apiSend<{ txHash?: string }>(`/api/refunds/${refundId}/${action}`, "POST", action === "reject" ? { note: "Rejected by owner" } : undefined);
      if (action === "payout" && result.txHash) {
        setNotice(`Payout submitted on testnet: ${result.txHash}`);
      }
      setReview(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {notice ? <Notice tone="success">{notice}</Notice> : null}

      {canRequest ? (
        <Card className="p-5">
          <h2 className="text-base font-semibold">Request a refund</h2>
          <p className="mt-1 text-[13px] text-muted">
            Refunds must reference a verified payment. Refund requests and approval are restricted to authorized owners.
          </p>
          {payments.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No verified payments are available to refund yet.</p>
          ) : (
            <form onSubmit={submitRequest} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="refund-payment" className="mb-1 block text-[13px] font-medium">Verified payment</label>
                <select id="refund-payment" className={inputClass} value={paymentId} onChange={(e) => setPaymentId(e.target.value)}>
                  {payments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.invoiceLabel.replace(/^Invoice /, "#")} · {formatMoney(p.appliedMinor, assetDecimals)} {p.assetCode}
                    </option>
                  ))}
                </select>
                {selected ? <p className="mt-1 text-[13px] text-muted [overflow-wrap:anywhere]">
                  {selected.invoiceLabel} · {formatMoney(selected.appliedMinor, assetDecimals)} {selected.assetCode} · Transaction {selected.txHash.slice(0, 10)}…
                </p> : null}
              </div>
              <div>
                <label htmlFor="refund-amount" className="mb-1 block text-[13px] font-medium">
                  Amount ({selected?.assetCode ?? "asset"})
                </label>
                <input id="refund-amount" className={inputClass} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 5.00"
                  aria-invalid={amount !== "" && !!amountCheck?.error}
                  aria-describedby={amount !== "" && amountCheck?.error ? "refund-amount-limit refund-amount-error" : "refund-amount-limit"} />
                {selected ? <p id="refund-amount-limit" className="mt-1 text-[13px] text-muted">
                  Available to refund for this invoice: {formatMoney(selected.remainingMinor, assetDecimals)} {selected.assetCode}
                </p> : null}
                {amount !== "" && amountCheck?.error ? <p id="refund-amount-error" className="mt-1 text-[13px] text-danger">{amountCheck.error}</p> : null}
              </div>
              <div>
                <label htmlFor="refund-destination" className="mb-1 block text-[13px] font-medium">Destination Stellar address</label>
                <input id="refund-destination" className={inputClass} value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="G… or M…"
                  aria-invalid={destination !== "" && !!addressError}
                  aria-describedby={destination !== "" && addressError ? "refund-destination-error" : undefined} />
                {destination !== "" && addressError ? <p id="refund-destination-error" className="mt-1 text-[13px] text-danger">{addressError}</p> : null}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="refund-reason" className="mb-1 block text-[13px] font-medium">Reason</label>
                <input id="refund-reason" className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Customer returned an item" maxLength={300} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={busy !== null || invalidRequest}>
                  {busy === "request" ? "Submitting…" : "Request refund"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      ) : null}

      {refunds.length === 0 ? (
        <Card className="p-6 text-sm text-muted">No refunds requested yet.</Card>
      ) : (
        <div className="space-y-3">
          {refunds.map((r) => (
            <Card key={r.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={r.status} />
                    <Money amount={r.amountMinor} decimals={assetDecimals} code={r.assetCode} className="font-semibold" />
                  </div>
                  <p className="mt-1 text-sm">{r.reason}</p>
                  <p className="mt-1 break-all text-[12px] text-muted">To: {r.destination}</p>
                  {r.txHash ? (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="break-all font-mono text-[12px] text-muted">{r.txHash}</span>
                      <CopyButton value={r.txHash} label="Copy hash" className="sl-control min-h-11 rounded-ctl border border-line px-2 text-[12px]" />
                    </div>
                  ) : null}
                  <p className="mt-1 text-[12px] text-muted">Requested {new Date(r.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {role === "owner" && r.status === "pending_approval" ? (
                    <>
                      <Button size="sm" onClick={() => setReview({id:r.id,action:"approve"})} disabled={busy !== null}>
                        {busy === `approve:${r.id}` ? "Approving…" : "Approve"}
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setReview({id:r.id,action:"reject"})} disabled={busy !== null}>
                        Reject
                      </Button>
                    </>
                  ) : null}
                  {role === "owner" && r.status === "approved" ? (
                    payoutEnabled ? (
                      <Button size="sm" variant="secondary" onClick={() => setReview({id:r.id,action:"payout"})} disabled={busy !== null}>
                        {busy === `payout:${r.id}` ? "Submitting…" : "Submit testnet payout"}
                      </Button>
                    ) : (
                      <Badge tone="neutral">Approved · settle from merchant wallet</Badge>
                    )
                  ) : null}
                </div>
              </div>
              {review?.id === r.id ? <div className="sl-feedback mt-4 rounded-[16px] border border-accent/25 bg-cloud p-4"><h3 className="font-semibold">Review {review.action === "payout" ? "Testnet payout" : `refund ${review.action === "approve" ? "approval" : "rejection"}`}</h3><dl className="mt-3 grid gap-2 text-sm"><div><dt className="text-muted">Amount and asset</dt><dd className="font-semibold"><Money amount={r.amountMinor} decimals={assetDecimals} code={r.assetCode}/></dd></div><div><dt className="text-muted">Destination</dt><dd className="break-all font-mono text-xs">{r.destination}</dd></div><div><dt className="text-muted">Reason</dt><dd>{r.reason}</dd></div></dl><div className="mt-4 flex flex-wrap gap-2"><Button variant={review.action === "reject" ? "danger" : "primary"} disabled={busy !== null} onClick={() => act(r.id, review.action)}>Confirm {review.action === "payout" ? "Testnet payout" : review.action === "approve" ? "approval" : "rejection"}</Button><Button variant="secondary" disabled={busy !== null} onClick={() => setReview(null)}>Go back</Button></div></div> : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
