"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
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
    <nav aria-label="Primary" className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-cloud/55 lg:flex">
      <div className="flex h-16 items-center gap-2 border-b border-line px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-charcoal text-sm font-semibold text-cloud">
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
                "flex min-h-[44px] items-center rounded-full px-3 text-sm transition-colors",
                active(item.href) ? "bg-surface font-semibold text-ink" : "text-ink hover:bg-surface",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  const shown = items.filter((item) => item.primary).slice(0, 4);
  const additional = items.filter((item) => !shown.includes(item));
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [pathname]);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-2 bottom-2 z-40 flex rounded-[28px] border border-line bg-surface/95 px-1 backdrop-blur-md lg:hidden"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      {shown.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active(item.href) ? "page" : undefined}
          onClick={closeMenu}
          className={cx(
            "my-1 flex min-h-[48px] min-w-0 flex-1 items-center justify-center rounded-full px-1 text-center text-[12px]",
            active(item.href) ? "bg-cloud font-semibold text-ink" : "text-muted",
          )}
        >
          {item.label}
        </Link>
      ))}
      {additional.length ? (
        <details
          className="my-1 min-w-0 flex-1"
          ref={menu}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            closeMenu();
            summary.current?.focus();
          }}
        >
          <summary
            ref={summary}
            className={cx("flex min-h-[48px] cursor-pointer list-none items-center justify-center rounded-full text-[12px] [&::-webkit-details-marker]:hidden", additional.some((item) => active(item.href)) ? "bg-cloud font-semibold text-ink" : "text-muted")}
          >
            More
          </summary>
          <ul className="absolute bottom-full right-0 mb-2 max-h-[50vh] min-w-48 overflow-auto rounded-card border border-line bg-surface p-2 shadow-[var(--shadow-preview)]">
            {additional.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={cx("flex min-h-11 items-center rounded-full px-3 text-sm hover:bg-cloud", active(item.href) && "bg-cloud font-semibold text-accent")}
                  onClick={closeMenu}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </nav>
  );
}