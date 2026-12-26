"use client";

import { useState, type FormEvent } from "react";
import { Badge, Button, Card, Notice, inputClass } from "@sottolink/ui";
import type { ApiKeyRecord } from "@sottolink/db";
import { apiSend } from "@/lib/client";
import { CopyButton } from "./CopyButton";

const scopes = [
  ["invoice:read", "Read invoices"],
  ["invoice:create", "Create invoices"],
  ["payment:read", "Read payments"],
  ["report:read", "Read reports"],
];

export function DeveloperKeys({ initialKeys }: { initialKeys: ApiKeyRecord[] }) {
  const [keys, setKeys] = useState(initialKeys);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [revokeId, setRevokeId] = useState<string | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const selected = data.getAll("scopes");
    if (selected.length === 0) {
      setError("Select at least one permission.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { key } = await apiSend<{ key: ApiKeyRecord & { key: string } }>("/api/api-keys", "POST", {
        name: data.get("name"),
        scopes: selected,
      });
      const { key: issuedSecret, ...record } = key;
      setSecret(issuedSecret);
      setKeys((previous) => [record, ...previous]);
      form.reset();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not create the API key.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    setBusy(true);
    setError(null);
    try {
      await apiSend(`/api/api-keys/${id}`, "DELETE");
      setKeys((previous) => previous.map((key) => key.id === id ? { ...key, revokedAt: new Date().toISOString() } : key));
      setRevokeId(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not revoke the API key.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <h2 className="font-semibold">API keys</h2>
      <p className="text-sm text-muted">Send the key as an Authorization Bearer token from your server.</p>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {secret ? (
        <div role="status" className="sl-feedback space-y-2 rounded-[16px] border border-accent/25 bg-cloud p-4">
          <p className="text-sm font-medium">Copy this key before leaving. It is shown once.</p>
          <p className="break-all font-mono text-sm">{secret}</p>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={secret} label="Copy API key" />
            <Button variant="secondary" size="sm" onClick={() => setSecret(null)}>Done</Button>
          </div>
        </div>
      ) : (
        <form className="space-y-3" onSubmit={create}>
          <label className="block max-w-sm text-sm font-medium">Key name<input className={inputClass} name="name" required maxLength={80} /></label>
          <fieldset className="rounded-[16px] border border-line bg-cloud/40 px-4 pb-3">
            <legend className="text-sm font-medium">Permissions</legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {scopes.map(([scope, label]) => (
                <label key={scope} className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" name="scopes" value={scope} />{label}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={busy}>{busy ? "Working…" : "Create API key"}</Button>
        </form>
      )}
      {keys.length ? (
        <ul className="divide-y divide-line border-t border-line">
          {keys.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium">{key.name}</p>
                <p className="break-words text-xs text-muted">{key.keyPrefix}… · {key.scopes.join(", ")}</p>
              </div>
              {key.revokedAt ? <Badge tone="neutral">Revoked</Badge> : revokeId === key.id ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => revoke(key.id)}>Confirm revocation</Button>
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => setRevokeId(null)}>Cancel</Button>
                </div>
              ) : (
                <Button variant="secondary" size="sm" disabled={busy} onClick={() => setRevokeId(key.id)}>Revoke</Button>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">No API keys created.</p>}
    </Card>
  );
}
