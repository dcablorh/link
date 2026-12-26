export default function Loading() {
  return <section aria-busy="true" aria-label="Loading workspace" className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5"><div><div className="sl-skeleton h-9 w-48 rounded-ctl"/><div className="sl-skeleton mt-3 h-4 w-60 max-w-full rounded-full"/></div><div className="sl-skeleton h-11 w-32 rounded-ctl"/></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[0,1,2,3].map(i=><div key={i} className="rounded-card border border-line bg-surface p-4"><div className="sl-skeleton h-3 w-2/3 rounded-full"/><div className="sl-skeleton mt-4 h-7 w-3/4 rounded-ctl"/><div className="sl-skeleton mt-3 h-3 w-1/2 rounded-full"/></div>)}</div>
    <div className="rounded-card border border-line bg-surface p-5"><div className="sl-skeleton h-5 w-36 rounded-full"/>{[0,1,2,3].map(i=><div key={i} className="mt-4 flex items-center gap-4 border-t border-line pt-4"><div className="sl-skeleton h-10 w-10 shrink-0 rounded-ctl"/><div className="flex-1"><div className="sl-skeleton h-4 w-3/5 rounded-full"/><div className="sl-skeleton mt-2 h-3 w-2/5 rounded-full"/></div><div className="sl-skeleton h-7 w-16 rounded-full"/></div>)}</div>
    <p role="status" className="sr-only">Loading workspace…</p>
  </section>;
}
