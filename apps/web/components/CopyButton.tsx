"use client";

import { useState } from "react";

export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [feedback, setFeedback] = useState<"copied" | "failed" | null>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("copied");
      setTimeout(() => setFeedback(null), 1800);
    } catch {
      setFeedback("failed");
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={
        className ??
        "sl-control min-h-11 rounded-[14px] border border-line bg-surface px-3 text-[13px] font-medium text-ink hover:border-accent/40 hover:bg-cloud focus-visible:ring-2 focus-visible:ring-accent"
      }
      aria-live="polite"
    >
      {feedback === "copied" ? "Copied" : feedback === "failed" ? "Copy failed · retry" : label}
    </button>
  );
}
