"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { cx } from "@sottolink/ui";
import { BrandMark, BrandIcon } from "./BrandIcon";

export interface NavItem {
  href: string;
  label: string;
  primary?: boolean;
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  return (
    <nav aria-label="Primary" className="workspace-sidebar sticky top-0 hidden h-[100dvh] w-[248px] shrink-0 self-start flex-col overflow-hidden lg:flex">
      <div className="flex h-[88px] items-center gap-3 border-b border-white/10 px-5">
        <BrandMark className="h-12 w-12 shrink-0" />
        <div>
          <p className="text-lg font-semibold leading-tight tracking-tight text-white">SottoLink</p>
          <p className="mt-1 text-xs text-slate-300">Merchant workspace</p>
        </div>
      </div>
      <p className="px-6 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">Workspace</p>
      <ul className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active(item.href) ? "page" : undefined}
              className={cx(
                "nav-item flex min-h-[46px] items-center gap-3 rounded-[14px] px-3 text-sm transition-colors",
                active(item.href) ? "bg-white font-semibold text-charcoal " : "text-slate-200 hover:bg-white/10 hover:text-white",
              )}
            >
              <BrandIcon name={item.href.slice(1)} />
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
      className="mobile-dock fixed inset-x-2 bottom-2 z-40 flex rounded-[24px] border border-line bg-surface/95 px-1 backdrop-blur-md lg:hidden"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      {shown.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active(item.href) ? "page" : undefined}
          onClick={closeMenu}
          className={cx(
            "my-1 flex min-h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[17px] px-0.5 text-center text-[10px]",
            active(item.href) ? "bg-cloud font-semibold text-ink" : "text-muted",
          )}
        >
          <BrandIcon name={item.href.slice(1)} className="h-[19px] w-[19px]" />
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
            className={cx("flex min-h-[50px] cursor-pointer list-none flex-col items-center justify-center gap-0.5 rounded-[17px] text-[10px] [&::-webkit-details-marker]:hidden", additional.some((item) => active(item.href)) ? "bg-cloud font-semibold text-ink" : "text-muted")}
          >
            <BrandIcon name="more" className="h-[19px] w-[19px]" />
            More
          </summary>
          <ul className="absolute bottom-full right-0 mb-2 max-h-[50vh] min-w-48 overflow-auto rounded-card border border-line bg-surface p-2 shadow-[var(--shadow-preview)]">
            {additional.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active(item.href) ? "page" : undefined}
                  className={cx("flex min-h-11 items-center gap-3 rounded-[12px] px-3 text-sm hover:bg-cloud", active(item.href) && "bg-cloud font-semibold text-accent")}
                  onClick={closeMenu}
                >
                  <BrandIcon name={item.href.slice(1)} />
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