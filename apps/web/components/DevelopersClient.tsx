"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, Notice, inputClass } from "@sottolink/ui";
import { ApiError, apiSend } from "@/lib/client";
import { CopyButton } from "@/components/CopyButton";

const ALL_SCOPES = ["invoice:read", "invoice:create", "payment:read", "report:read"] as const;

export interface ApiKeyView {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  revokedAt: string | null;
  createdAt: string;
}

export interface WebhookView {
  id: string;
  url: string;
  description: string | null;
  active: boolean;
  createdAt: string;
}

const QUICK_DOCS = [
  "# List invoices with a scoped bearer key",
  'curl -H "Authorization: Bearer sl_live_..." https://your-host/api/invoices',
  "",
  "# Verify webhook signature (X-SottoLink-Signature: t=<unix>,v1=<hex>)",
  '# HMAC-SHA256(signingSecret, "<timestamp>.<rawBody>")',
].join("\n");

export function DevelopersClient({
  initialKeys,
  initialWebhooks,
}: {
  initialKeys: ApiKeyView[];
  initialWebhooks: WebhookView[];
}) {
  const router = useRouter();
  const [keys, setKeys] = useState(initialKeys);
  const [webhooks, setWebhooks] = useState(initialWebhooks);

  const [keyName, setKeyName] = useState("");
  const [scopes, setScopes] = useState<string[]>(["invoice:read", "payment:read"]);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookDesc, setWebhookDesc] = useState("");
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleScope(scope: string) {
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));
  }

  async function onCreateKey(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRevealedKey(null);
    if (!keyName.trim() || scopes.length === 0) {
      setError("Enter a key name and select at least one scope.");
      return;
    }
    setBusy(true);
    try {
      const res = await apiSend<{ key: ApiKeyView & { secret?: string; rawKey?: string } }>("/api/api-keys", "POST", {
        name: keyName.trim(),
        scopes,
      });
      setKeys((prev) => [res.key, ...prev]);
      setRevealedKey(res.key.rawKey ?? res.key.secret ?? null);
      setKeyName("");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create API key.");
    } finally {
      setBusy(false);
    }
  }

  async function onRevokeKey(id: string) {
    setError(null);
    setBusy(true);
    try {
      await apiSend(`/api/api-keys/${id}`, "DELETE");
      setKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, revokedAt: new Date().toISOString() } : k)),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not revoke API key.");
    } finally {
      setBusy(false);
    }
  }

  async function onCreateWebhook(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRevealedSecret(null);
    setBusy(true);
    try {
      const res = await apiSend<{ endpoint: WebhookView & { signingSecret?: string; secret?: string } }>(
        "/api/webhooks",
        "POST",
        {
          url: webhookUrl.trim(),
          description: webhookDesc.trim() || undefined,
        },
      );
      setWebhooks((prev) => [res.endpoint, ...prev]);
      setRevealedSecret(res.endpoint.signingSecret ?? res.endpoint.secret ?? null);
      setWebhookUrl("");
      setWebhookDesc("");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not register webhook.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <Notice tone="danger">{error}</Notice> : null}

      {revealedKey ? (
        <Notice tone="warning">
          <p className="font-semibold">Copy your API key now — it will not be shown again</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-canvas px-2 py-1 font-mono text-[12px]">{revealedKey}</code>
            <CopyButton value={revealedKey} label="Copy key" />
          </div>
        </Notice>
      ) : null}

      {revealedSecret ? (
        <Notice tone="warning">
          <p className="font-semibold">Copy your webhook signing secret now — it will not be shown again</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-canvas px-2 py-1 font-mono text-[12px]">{revealedSecret}</code>
            <CopyButton value={revealedSecret} label="Copy secret" />
          </div>
        </Notice>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold">Create scoped API key</h2>
          <form onSubmit={onCreateKey} className="space-y-4">
            <Field label="Key label" htmlFor="key-name">
              <input
                id="key-name"
                className={inputClass}
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="ERP Sync"
                required
              />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Scopes</legend>
              <div className="flex flex-wrap gap-2">
                {ALL_SCOPES.map((s) => (
                  <label key={s} className="inline-flex cursor-pointer items-center gap-1.5 rounded-ctl border border-line px-2.5 py-1.5 text-[13px]">
                    <input
                      type="checkbox"
                      checked={scopes.includes(s)}
                      onChange={() => toggleScope(s)}
                    />
                    <span className="font-mono text-[12px]">{s}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" disabled={busy}>
              Create API key
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-4">
            <h3 className="mb-2 text-sm font-semibold">Issued keys ({keys.length})</h3>
            {keys.length === 0 ? (
              <p className="text-[13px] text-muted">No API keys created yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {keys.map((k) => (
                  <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <div>
                      <p className="font-medium">
                        {k.name}{" "}
                        <span className="font-mono text-[12px] text-muted">({k.keyPrefix}...)</span>
                      </p>
                      <p className="font-mono text-[11px] text-muted">{k.scopes.join(", ")}</p>
                    </div>
                    {k.revokedAt ? (
                      <Badge tone="neutral">Revoked</Badge>
                    ) : (
                      <Button size="sm" variant="danger" disabled={busy} onClick={() => onRevokeKey(k.id)}>
                        Revoke
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-base font-semibold">Webhook endpoints</h2>
          <form onSubmit={onCreateWebhook} className="space-y-4">
            <Field label="Endpoint URL (HTTPS)" htmlFor="wh-url">
              <input
                id="wh-url"
                type="url"
                className={inputClass}
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://example.com/webhooks/sottolink"
                required
              />
            </Field>
            <Field label="Description (optional)" htmlFor="wh-desc">
              <input
                id="wh-desc"
                className={inputClass}
                value={webhookDesc}
                onChange={(e) => setWebhookDesc(e.target.value)}
                placeholder="Order fulfillment service"
              />
            </Field>
            <Button type="submit" disabled={busy}>
              Register endpoint
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-4">
            <h3 className="mb-2 text-sm font-semibold">Registered endpoints ({webhooks.length})</h3>
            {webhooks.length === 0 ? (
              <p className="text-[13px] text-muted">No webhook endpoints registered yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {webhooks.map((w) => (
                  <li key={w.id} className="py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <p className="break-all font-mono text-[12px]">{w.url}</p>
                      <Badge tone={w.active ? "success" : "neutral"}>{w.active ? "Active" : "Inactive"}</Badge>
                    </div>
                    {w.description ? <p className="text-[12px] text-muted">{w.description}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-2 text-base font-semibold">Quick API &amp; HMAC verification</h2>
        <pre className="overflow-x-auto rounded-ctl bg-canvas p-3 font-mono text-[12px] text-ink">
          {QUICK_DOCS}
        </pre>
      </Card>
    </div>
  );
}
