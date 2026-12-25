export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-4">
      <div className="h-9 w-56 rounded-ctl bg-line/60" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-card border border-line bg-surface" />
        ))}
      </div>
      <div className="h-64 rounded-card border border-line bg-surface" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
