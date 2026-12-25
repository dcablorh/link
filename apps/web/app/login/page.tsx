"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inputClass } from "@sottolink/ui";

const DEMO_USERS = [
  { email: "owner@sottolink.test", label: "Ama · Owner", note: "Full access, refund approval, settings" },
  { email: "cashier@sottolink.test", label: "Kofi · Cashier", note: "POS and invoices only" },
  { email: "accountant@sottolink.test", label: "Adjoa · Accountant", note: "Reports, exceptions, read-only" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@sottolink.test");
  const [password, setPassword] = useState("sottolink-demo");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-card bg-accent text-xl font-bold text-white">
            S
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">SottoLink</h1>
          <p className="mt-1 text-sm text-muted">Merchant checkout and automatic reconciliation</p>
          <span className="mt-2 inline-block rounded-full border border-warn/30 bg-warn/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-warn">
            Stellar Testnet
          </span>
        </div>

        <form onSubmit={submit} className="rounded-card border border-line bg-surface p-6 shadow-sm" aria-label="Sign in">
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
            disabled={pending}
            className="flex min-h-[44px] w-full items-center justify-center rounded-ctl bg-accent px-4 text-sm font-medium text-white hover:bg-[#8f4f20] disabled:opacity-60"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-5 rounded-card border border-line bg-surface p-4">
          <p className="mb-2 text-[13px] font-medium text-muted">Demo accounts (password: sottolink-demo)</p>
          <div className="space-y-2">
            {DEMO_USERS.map((u) => (
              <button
                key={u.email}
                type="button"
                onClick={() => {
                  setEmail(u.email);
                  setPassword("sottolink-demo");
                }}
                className="w-full rounded-ctl border border-line px-3 py-2 text-left text-sm hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="font-medium">{u.label}</span>
                <span className="block text-[13px] text-muted">{u.note}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="mt-4 text-center text-[13px] text-muted">
          Testnet only. Demo accounts use a seeded local password; do not reuse real credentials.
        </p>
      </div>
    </main>
  );
}
