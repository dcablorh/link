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
      <SidebarNav items={items} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-ctl bg-accent text-sm font-bold text-white md:hidden">
              S
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{session.storeName}</p>
              <p className="truncate text-[12px] text-muted">
                {session.name} · <span className="capitalize">{session.role}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide text-warn sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden />
              Stellar Testnet
            </span>
            <LogoutButton />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-10">{children}</main>
      </div>
      <MobileNav items={items} />
    </div>
  );
}
