"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark, BrandIcon } from "@/components/BrandIcon";
import { inputClass } from "@sottolink/ui";

const DEMO_USERS = [
  { email: "owner@sottolink.test", label: "Ama · Owner", note: "Full access, refund approval, settings" },
  { email: "cashier@sottolink.test", label: "Kofi · Cashier", note: "POS, invoices, catalog and payment review" },
  { email: "accountant@sottolink.test", label: "Adjoa · Accountant", note: "Reports, reconciliation and refund history" },
];

export function LoginForm({ circleAvailable = false }: { circleAvailable?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("owner@sottolink.test");
  const [password, setPassword] = useState("sottolink-demo");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Sign in failed");
        setPending(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <main className="signin">
      <aside aria-hidden="true"><span>One sale.<br/><em>One reference.</em></span></aside>
      <div className="sl-page w-full max-w-md">
        <header className="mb-5 rounded-[28px] border border-white bg-surface/75 px-6 py-7 shadow-[var(--shadow-preview)] backdrop-blur-sm sm:px-8">
          <a href="/" className="mb-5 inline-flex min-h-11 items-center gap-2 font-semibold">
            <BrandMark className="h-11 w-11"/>
            SottoLink
          </a>
          <h1 className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.03em] sm:text-[40px]">Merchant sign in</h1>
          <p className="mt-3 text-sm leading-6 text-muted">{circleAvailable
            ? "Select a legacy sample role, or use an individually provisioned Circle Testnet workspace account."
            : "Select a sample role to try the shop."}</p>
        </header>
        <div className="sl-card mt-5 rounded-card border border-line bg-surface p-4">
          <p className="mb-2 text-[13px] font-medium text-muted">{circleAvailable ? "Legacy sample roles" : "Sample roles"}</p>
          <div className="space-y-2">
            {DEMO_USERS.map((u) => (
              <button
                key={u.email}
                type="button"
                disabled={!ready || pending}
                aria-pressed={email === u.email}
                onClick={() => {
                  setEmail(u.email);
                  setPassword("sottolink-demo");
                }}
                className={`min-h-12 w-full rounded-ctl border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent ${email === u.email ? "border-accent bg-cloud" : "border-line hover:bg-cloud"}`}
              >
                <span className="flex items-center justify-between gap-2 font-medium">{u.label}{email === u.email && <span aria-hidden="true" className="text-xs font-semibold text-accent">Selected</span>}</span>
                <span className="block text-[13px] text-muted">{u.note}</span>
              </button>
            ))}
          </div>
        </div>
        {circleAvailable ? (
          <button type="button" className="mb-3 mt-3 text-sm font-medium text-accent underline" onClick={() => { setEmail(""); setPassword(""); setError(null); }}>Sign in to your Circle Testnet workspace</button>
        ) : null}
        <form method="post" onSubmit={submit} className={`sl-card rounded-card border border-line bg-surface p-6 ${circleAvailable ? "" : "mt-3"}`} aria-label="Sign in">
          <div className="mb-4">
            <label htmlFor="email" className="mb-1 block text-[13px] font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label htmlFor="password" className="mb-1 block text-[13px] font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error ? (
            <p role="alert" className="mb-3 rounded-ctl border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={!ready || pending}
            className="sl-control sl-primary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[14px] bg-charcoal px-4 text-sm font-medium text-white hover:bg-charcoal/90 disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}{!pending && <BrandIcon name="arrow" className="h-4 w-4"/>}
          </button>
        </form>

        <p className="mt-4 text-center text-[13px] text-muted">
          These accounts are shared. Use the provided credentials only.
        </p>
      </div>
    </main>
  );
}
