"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { cx } from "@sottolink/ui";
import { BrandMark, BrandIcon } from "./BrandIcon";

export interface NavItem {
  href: string;
  label: string;
  primary?: boolean;
}

const PIN_KEY = "sottolink.navigation.pinned";

export function SidebarNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [pinned, setPinned] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const priorPath = useRef(pathname);
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));

  useEffect(() => {
    try { setPinned(localStorage.getItem(PIN_KEY) === "true"); } catch { /* Local preference is optional. */ }
  }, []);

  useEffect(() => {
    if (priorPath.current !== pathname && nav.current?.contains(document.activeElement)) {
      document.getElementById("workspace-content")?.focus({ preventScroll: true });
    }
    priorPath.current = pathname;
  }, [pathname]);

  function togglePin() {
    const next = !pinned;
    setPinned(next);
    try { localStorage.setItem(PIN_KEY, String(next)); } catch { /* Keep working for this session. */ }
  }

  return (
    <aside className="workspace-rail sticky top-0 hidden h-[100dvh] shrink-0 self-start lg:block" data-pinned={pinned}>
      <nav ref={nav} aria-label="Primary" className="workspace-sidebar absolute inset-y-0 left-0 flex flex-col overflow-hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pinned) {
            document.getElementById("workspace-content")?.focus({ preventScroll: true });
          }
        }}>
        <div className="rail-brand flex h-[88px] shrink-0 items-center gap-3 border-b border-white/10">
          <BrandMark className="h-10 w-10 shrink-0" />
          <div className="rail-copy min-w-0 whitespace-nowrap">
            <p className="text-lg font-semibold leading-tight tracking-tight text-white">SottoLink</p>
            <p className="mt-1 text-xs text-slate-300">Merchant workspace</p>
          </div>
        </div>
        <p className="rail-caption px-6 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300">Workspace</p>
        <ul className="rail-list flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-label={item.label}
                title={item.label}
                aria-current={active(item.href) ? "page" : undefined}
                className={cx(
                  "nav-item rail-link flex min-h-[46px] items-center gap-3 rounded-[14px] px-3 text-sm transition-colors",
                  active(item.href) ? "bg-white font-semibold text-charcoal" : "text-slate-200 hover:bg-white/10 hover:text-white",
                )}
              >
                <BrandIcon name={item.href.slice(1)} className="h-5 w-5 shrink-0"/>
                <span className="rail-copy whitespace-nowrap">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="shrink-0 border-t border-white/10 px-3 py-3">
          <button type="button" onClick={togglePin} aria-pressed={pinned}
            aria-label="Keep navigation expanded" title={pinned ? "Unpin navigation" : "Pin navigation open"}
            className="nav-item rail-link flex min-h-11 w-full items-center gap-3 rounded-[14px] px-3 text-sm text-slate-200 hover:bg-white/10 hover:text-white">
            <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 10l2 2-2 2"/></svg>
            <span className="rail-copy whitespace-nowrap">{pinned ? "Unpin sidebar" : "Pin sidebar open"}</span>
          </button>
        </div>
      </nav>
    </aside>
  );
}

export function MobileNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
  const shown = items.filter((item) => item.primary).slice(0, 4);
  const additional = items.filter((item) => !shown.includes(item));
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const dock = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);

  function reveal() {
    hiddenRef.current = false;
    setHidden(false);
  }

  useEffect(() => {
    if (menu.current) menu.current.open = false;
    reveal();
  }, [pathname]);

  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    let distance = 0;
    let frame = 0;
    let direction = 0;
    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const y = Math.max(0, window.scrollY);
        const delta = y - previous;
        previous = y;
        if (y <= 32 || menu.current?.open || dock.current?.contains(document.activeElement)) {
          distance = 0;
          reveal();
          return;
        }
        if (!delta) return;
        const nextDirection = Math.sign(delta);
        if (nextDirection !== direction) distance = 0;
        direction = nextDirection;
        distance += Math.abs(delta);
        if (direction > 0 && distance >= 64 && !hiddenRef.current) {
          hiddenRef.current = true;
          setHidden(true);
        } else if (direction < 0 && distance >= 20 && hiddenRef.current) {
          reveal();
        }
      });
    }
    const resize = () => { previous = Math.max(0, window.scrollY); distance = 0; reveal(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  return (
    <>
    {hidden ? <button type="button" className="mobile-dock-reveal fixed bottom-2 left-1/2 z-40 flex min-h-11 -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink shadow-[var(--shadow-preview)] lg:hidden"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }} aria-controls="mobile-primary-nav" aria-expanded={false}
      onClick={() => {
        reveal();
        requestAnimationFrame(() => {
          const current = dock.current?.querySelector<HTMLElement>('[aria-current="page"]');
          const target = current?.getClientRects().length ? current : summary.current ?? dock.current?.querySelector<HTMLElement>("a");
          target?.focus({ preventScroll: true });
        });
      }}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6"/></svg>
      Show navigation
    </button> : null}
    <nav
      id="mobile-primary-nav"
      ref={dock}
      data-hidden={hidden}
      inert={hidden}
      onFocusCapture={reveal}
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
    </>
  );
}