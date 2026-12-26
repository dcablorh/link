import type { SVGProps } from "react";

/** Original SottoLink monogram: two interlocking, offset paths. */
export function BrandMark({ className = "", ...props }: SVGProps<SVGSVGElement>) {
  return <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className={className} {...props}>
    <rect width="48" height="48" rx="15" fill="#17264A" />
    <path d="M13 25.5l9.5-9.5a7 7 0 019.9 0l2.2 2.2a7 7 0 010 9.9l-2.4 2.4" stroke="#C8D9FF" strokeWidth="3.6" strokeLinecap="round"/>
    <path d="M35 22.5l-9.5 9.5a7 7 0 01-9.9 0l-2.2-2.2a7 7 0 010-9.9l2.4-2.4" stroke="#82A5FF" strokeWidth="3.6" strokeLinecap="round"/>
    <circle cx="24" cy="24" r="2" fill="#FFF4D3" />
  </svg>;
}

export function BrandIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M14 17h6M17 14v6"/></>,
    invoices: <><path d="M7 3.5h7l4 4V20a.5.5 0 01-.8.4L15 19l-3 1.5L9 19l-2.2 1.4A.5.5 0 016 20V4.5A1 1 0 017 3.5Z"/><path d="M13.5 4v4H18M9 12h6M9 15h4"/></>,
    pos: <><rect x="3.5" y="4" width="17" height="12" rx="2"/><path d="M7 8h10M9 20h6M12 16v4M7 12h2M12 12h5"/></>,
    payments: <><rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 10h17M8 15h3M15 15h2"/></>,
    exceptions: <><path d="M12 4l9 15H3L12 4Z"/><path d="M12 9v4m0 3h.01"/></>,
    refunds: <><path d="M9 7H5v4m.5-3A8 8 0 1112 20M5 11l4-4"/><path d="M9 13h6M12 10l-3 3 3 3"/></>,
    catalog: <><path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8M8 6l8 4"/></>,
    reports: <><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 16v-4M12 16V8M16 16v-6"/></>,
    settings: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="2.5" fill="currentColor" stroke="none"/></>,
    developers: <><path d="M9 7l-5 5 5 5M15 7l5 5-5 5M13 5l-2 14"/></>,
    more: <><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/></>,
    arrow: <><path d="M4 12h15M14 7l5 5-5 5"/></>,
    link: <><path d="M10 13l4-4m-5 8l-1 1a4 4 0 01-5.7-5.7l4-4A4 4 0 0112 8m0 8a4 4 0 005.7 0l4-4A4 4 0 0016 6l-1 1"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>{icons[name] ?? icons.more}</svg>;
}
