"use client";
import { useRef } from "react";
import { BrandMark, BrandIcon } from "./BrandIcon";
import { LinkButton } from "@sottolink/ui";
const links = [["#product", "Product"], ["#merchant-workflow", "How it works"], ["#teams", "For teams"], ["#faq", "FAQ"]] as const;
export function PublicNav() {
 const menu = useRef<HTMLDetailsElement>(null);
 return <header className="sticky top-3 z-30 mx-auto mb-4 mt-3 flex min-h-[68px] max-w-[1200px] items-center justify-between gap-2 rounded-[24px] border border-white/90 bg-white/85 px-3 shadow-[var(--shadow-card)] backdrop-blur-xl sm:mb-6 sm:mt-5 sm:px-5">
  <a href="/" className="inline-flex min-h-11 shrink-0 items-center gap-2 text-lg font-semibold tracking-tight text-ink"><BrandMark className="h-10 w-10"/> SottoLink</a>
  <nav aria-label="Public navigation" className="hidden items-center gap-1 lg:flex">{links.map(([href,label])=><a key={href} href={href} className="sl-control inline-flex min-h-11 items-center rounded-[12px] px-3 text-sm font-medium text-muted hover:bg-cloud hover:text-ink">{label}</a>)}</nav>
  <div className="flex min-w-0 items-center gap-2">
   <details ref={menu} className="relative lg:hidden" onKeyDown={event=>{if(event.key==='Escape'&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}>
    <summary className="sl-control flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-[12px] px-2 text-xs font-medium text-muted hover:bg-cloud [&::-webkit-details-marker]:hidden"><BrandIcon name="more" className="h-5 w-5"/> Menu</summary>
    <ul className="absolute right-0 top-full mt-3 w-48 rounded-[18px] border border-line bg-white p-2 shadow-[var(--shadow-preview)]">{links.map(([href,label])=><li key={href}><a href={href} onClick={()=>{if(menu.current)menu.current.open=false;}} className="flex min-h-11 items-center justify-between rounded-ctl px-3 text-sm font-medium hover:bg-cloud">{label}<BrandIcon name="arrow" className="h-4 w-4 text-accent"/></a></li>)}</ul>
   </details>
   <LinkButton href="/login" className="shrink-0 px-3 text-sm"><span className="hidden sm:inline">Merchant </span>Sign in <BrandIcon name="arrow" className="hidden h-4 w-4 sm:inline"/></LinkButton>
  </div>
 </header>;
}
