"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";

export function RunIndexerButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await apiSend<{
        snapshot: { scanned: number; credited: number; exceptions: number; rejected: number; duplicates: number; latestLedger: number };
        expired: number;
      }>("/api/indexer/run", "POST");
      setMessage(
        `Scanned ${result.snapshot.scanned} events: ${result.snapshot.credited} credited, ${result.snapshot.exceptions} held, ${result.snapshot.rejected} rejected, ${result.snapshot.duplicates} duplicates. Ledger ${result.snapshot.latestLedger}.`,
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Ledger check failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="secondary" onClick={run} disabled={busy}>
        {busy ? "Checking ledger…" : "Check ledger now"}
      </Button>
      {message ? <Notice tone="success">{message}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
