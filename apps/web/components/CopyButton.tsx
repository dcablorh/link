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
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={
        className ??
        "min-h-[36px] rounded-ctl border border-line bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas focus-visible:ring-2 focus-visible:ring-accent"
      }
      aria-live="polite"
    >
      {copied ? "Copied" : label}
    </button>
  );
}
