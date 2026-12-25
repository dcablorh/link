"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

function csrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)sl_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]!) : "";
}

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "x-csrf-token": csrfToken() },
      });
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="min-h-[36px] rounded-ctl border border-line bg-surface px-3 text-[13px] text-muted hover:bg-canvas disabled:opacity-50"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
