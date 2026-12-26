import type { ReactNode } from "react";
import { requireSession } from "@/lib/auth";
import { SidebarNav, MobileNav, type NavItem } from "@/components/Nav";
import { LogoutButton } from "@/components/LogoutButton";

const NAV_BY_ROLE: Record<string, NavItem[]> = {
  owner: [
    { href: "/dashboard", label: "Dashboard", primary: true },
    { href: "/invoices", label: "Invoices", primary: true },
    { href: "/pos", label: "POS", primary: true },
    { href: "/payments", label: "Payments", primary: true },
    { href: "/exceptions", label: "Exceptions" },
    { href: "/refunds", label: "Refunds" },
    { href: "/catalog", label: "Catalog" },
    { href: "/reports", label: "Reports" },
    { href: "/settings", label: "Settings" },
    { href: "/developers", label: "Developers" },
  ],
  cashier: [
    { href: "/dashboard", label: "Today", primary: true },
    { href: "/invoices", label: "Invoices", primary: true },
    { href: "/pos", label: "POS", primary: true },
    { href: "/catalog", label: "Catalog", primary: true },
    { href: "/payments", label: "Payments" },
    { href: "/exceptions", label: "Exceptions" },
  ],
  accountant: [
    { href: "/dashboard", label: "Dashboard", primary: true },
    { href: "/invoices", label: "Invoices", primary: true },
    { href: "/payments", label: "Payments", primary: true },
    { href: "/exceptions", label: "Exceptions", primary: true },
    { href: "/refunds", label: "Refunds", primary: true },
    { href: "/reports", label: "Reports" },
  ],
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const items = NAV_BY_ROLE[session.role] ?? NAV_BY_ROLE.owner!;
  return (
    <div className="flex min-h-screen">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-ctl focus:bg-charcoal focus:px-4 focus:py-3 focus:text-white">Skip to workspace content</a>
      <SidebarNav items={items} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-charcoal text-sm font-semibold text-cloud lg:hidden">
              S
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{session.storeName}</p>
              <p className="truncate text-[12px] text-muted">
                {session.name} · <span className="capitalize">{session.role}</span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cloud px-2 py-1 text-[10px] font-medium text-accent sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              <span className="hidden sm:inline">Stellar Testnet</span><span className="sm:hidden" aria-label="Stellar Testnet">Testnet</span>
            </span>
            <LogoutButton />
          </div>
        </header>
        <main id="workspace-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6 lg:px-8 lg:pb-10">{children}</main>
      </div>
      <MobileNav items={items} />
    </div>
  );
}
