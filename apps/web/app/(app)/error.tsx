"use client";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-card border border-danger/25 bg-danger/5 p-6">
      <h1 className="text-lg font-semibold text-ink">Something went wrong</h1>
      <p className="mt-1 text-sm text-muted">
        {error.message || "We could not load this page. Your data is safe; please try again."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 min-h-[44px] rounded-full bg-charcoal px-4 text-sm font-medium text-cloud hover:bg-charcoal/90"
      >
        Try again
      </button>
    </div>
  );
}
