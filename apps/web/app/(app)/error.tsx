"use client";
import { BrandIcon } from "@/components/BrandIcon";
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div role="alert" className="sl-feedback rounded-card border border-danger/25 bg-surface p-7 shadow-[var(--shadow-card)]">
    <div className="mb-4 grid h-12 w-12 place-items-center rounded-ctl bg-danger/10 text-danger"><BrandIcon name="exceptions" className="h-6 w-6"/></div><h1 className="text-xl font-semibold text-ink">We couldn’t load this page</h1>
    <p className="mt-2 text-sm text-muted">Try again. If you were changing an invoice or payment, check its latest status before making another attempt.</p>
    <button type="button" onClick={reset} className="sl-control sl-primary mt-5 min-h-11 rounded-[14px] px-4 text-sm font-medium text-white">Try again</button>
  </div>;
}
