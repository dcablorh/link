"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";

export function SettingsClient({
  initialSettlementAddress,
  initialContractId,
  isOwner,
}: {
  initialSettlementAddress: string;
  initialContractId: string;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [settlementAddress, setSettlementAddress] = useState(initialSettlementAddress);
  const [contractId, setContractId] = useState(initialContractId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await apiSend("/api/settings/store", "POST", {
        settlementAddress: settlementAddress.trim(),
        contractId: contractId.trim() || undefined,
      });
      setNotice("Settlement settings saved.");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save settlement settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-base font-semibold">Stellar settlement &amp; CAP-84 routing</h2>
      <p className="mb-4 text-[13px] text-muted">
        Invoices route payments to muxed contract addresses (W...) derived from the routing contract ID and each invoice sequence number.
      </p>
      {error ? (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      ) : null}
      {notice ? (
        <div className="mb-4">
          <Notice tone="success">{notice}</Notice>
        </div>
      ) : null}
      <form onSubmit={onSave} className="space-y-4">
        <Field
          label="Settlement address (G... account or C... contract)"
          htmlFor="settlement-address"
          hint="Destination where swept store funds settle."
        >
          <input
            id="settlement-address"
            className={inputClass + " font-mono text-[13px]"}
            value={settlementAddress}
            onChange={(e) => setSettlementAddress(e.target.value)}
            disabled={!isOwner || busy}
            required
          />
        </Field>
        <Field
          label="CAP-84 routing contract ID (C...)"
          htmlFor="routing-contract"
          hint="Soroban contract address used to derive per-invoice W... payment addresses."
        >
          <input
            id="routing-contract"
            className={inputClass + " font-mono text-[13px]"}
            value={contractId}
            onChange={(e) => setContractId(e.target.value)}
            disabled={!isOwner || busy}
            placeholder="C..."
          />
        </Field>
        {isOwner ? (
          <Button type="submit" disabled={busy}>
            {busy ? "Saving..." : "Save settlement settings"}
          </Button>
        ) : (
          <p className="text-[13px] text-muted">Only the store owner can modify settlement addresses.</p>
        )}
      </form>
    </Card>
  );
}
