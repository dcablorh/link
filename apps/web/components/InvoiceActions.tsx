"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";
import { CopyButton } from "./CopyButton";

export function InvoiceActions({
  invoiceId,
  status,
  publicUrl,
  wAddress,
  canWrite,
}: {
  invoiceId: string;
  status: string;
  publicUrl: string | null;
  wAddress: string | null;
  canWrite: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: "publish" | "cancel") {
    setError(null);
    setBusy(action);
    try {
      await apiSend(`/api/invoices/${invoiceId}/${action}`, "POST");
      setConfirmCancel(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const canCancel = canWrite && ["draft", "open", "expired"].includes(status);

  return (
    <div className="space-y-3">
      {publicUrl && ["open", "partially_paid"].includes(status) ? (
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton value={publicUrl} label="Copy payment link" />
          {wAddress ? <CopyButton value={wAddress} label="Copy W address" /> : null}
        </div>
      ) : null}
      {canWrite && status === "draft" ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => run("publish")} disabled={busy !== null}>
            {busy === "publish" ? "Publishing…" : "Publish invoice"}
          </Button>
          <Button variant="danger" onClick={() => setConfirmCancel(true)} disabled={busy !== null || confirmCancel}>
            Cancel draft
          </Button>
        </div>
      ) : null}
      {canCancel && status !== "draft" ? (
        <Button variant="danger" size="sm" onClick={() => setConfirmCancel(true)} disabled={busy !== null || confirmCancel}>
          {busy === "cancel" ? "Cancelling…" : "Cancel invoice"}
        </Button>
      ) : null}
      {confirmCancel ? <div className="sl-feedback rounded-[16px] border border-danger/25 bg-danger/5 p-4"><p className="font-semibold text-danger">Cancel this {status === "draft" ? "draft" : "invoice"}?</p><p className="mt-2 text-sm text-muted">This will stop new payments for this invoice. Review its current ledger status before confirming.</p><div className="mt-3 flex flex-wrap gap-2"><Button variant="danger" onClick={() => run("cancel")} disabled={busy !== null}>{busy === "cancel" ? "Cancelling…" : "Confirm cancellation"}</Button><Button variant="secondary" onClick={() => setConfirmCancel(false)} disabled={busy !== null}>Keep invoice</Button></div></div> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
