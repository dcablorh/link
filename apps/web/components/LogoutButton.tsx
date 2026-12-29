"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useWorkspaceWork } from "./WorkspaceWork";

function csrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)sl_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]!) : "";
}

export function LogoutButton() {
  const router = useRouter();
  const { clearWork } = useWorkspaceWork();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function logout() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "x-csrf-token": csrfToken() },
      });
      if (!response.ok) throw new Error("Could not sign out");
      clearWork();
      router.push("/login");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="sl-control min-h-11 shrink-0 whitespace-nowrap rounded-[14px] border border-line bg-surface px-3 text-[13px] text-muted hover:bg-cloud disabled:opacity-50"
    >
      {busy ? "Signing out…" : failed ? "Retry sign out" : "Sign out"}
    </button>
  );
}
