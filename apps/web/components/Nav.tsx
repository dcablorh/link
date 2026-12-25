"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@sottolink/ui";

export interface NavItem {
  href: string;
  label: string;
  primary?: boolean;
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  return (
    <nav aria-label="Primary" className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-surface md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-line px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-ctl bg-accent text-sm font-bold text-white">
          S
        </span>
        <div>
          <p className="text-sm font-semibold leading-tight">SottoLink</p>
          <span className="inline-block rounded-full border border-warn/30 bg-warn/10 px-1.5 text-[10px] font-medium uppercase tracking-wide text-warn">
            Testnet
          </span>
        </div>
      </div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active(item.href) ? "page" : undefined}
              className={cx(
                "flex min-h-[40px] items-center rounded-ctl px-3 text-sm transition-colors",
                active(item.href) ? "bg-accent/10 font-medium text-accent" : "text-ink hover:bg-canvas",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-t border-line p-3">
        <Link href="/pos" className="flex min-h-[44px] items-center justify-center rounded-ctl bg-accent px-3 text-sm font-medium text-white hover:bg-[#8f4f20]">
          Open POS
        </Link>
      </div>
    </nav>
  );
}

export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  const shown = items.filter((i) => i.primary).slice(0, 5);
  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {shown.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active(item.href) ? "page" : undefined}
          className={cx(
            "flex min-h-[56px] flex-1 items-center justify-center px-1 text-center text-[12px]",
            active(item.href) ? "font-medium text-accent" : "text-muted",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
