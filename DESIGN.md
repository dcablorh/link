# SottoLink design

**Current direction: Signal & Settlement, editorial refinement.** The tonal gradient refinement at the end supersedes earlier gradient rules; other component and motion rules remain authoritative; the original Bevel-reference notes are retained for provenance.

## Previous baseline

The visual direction adapts the supplied Bevel style reference to merchant payments. SottoLink uses a white canvas, charcoal primary actions, cloud-blue panels, large system typography and one sky-to-warm gradient for public entry points. The public preview depicts an illustrative invoice and is labeled as an example.

## Tokens and layout

- Shared tokens live in `apps/web/app/globals.css` and map to the existing Tailwind configuration. Shared controls and cards live in `packages/ui`.
- White is the default canvas. Cloud is a borderless emphasis surface for workflow steps, summary metrics and the checkout payment panel. Charcoal marks primary actions. Metric blue is reserved for links, active states and focus.
- Body gray is darkened from the supplied reference for legibility on white and cloud. Semantic colors retain explicit status text. Payment amounts use tabular numerals.
- Public sections use 48px spacing on small screens and 80px on larger screens. Cards use 24px radii, and primary buttons use pill shapes. Merchant pages keep compact section spacing for scanning records.
- The public landing page presents the product and leads to sign-in. The merchant workspace uses dedicated invoice, POS, payments, exceptions, refunds, catalog, report, settings and developer routes. The mobile More menu provides access to the secondary routes.
- Checkout presents the invoice and payment details side by side on larger screens and stacks them on phones. Wallet review displays the exact transfer, destination and maximum network fee before signing. Technical routing details are available on demand.
- Browser review is performed at 360px, 768px and 1440px. Interactive states include visible focus, disabled pre-hydration or pending controls where required, reduced motion and concise failure feedback.

DoItWell redesign mode guided the shared token migration and landing-to-checkout review. The installed catalog snapshot was used because the private catalog credentials were unavailable. The existing React and Tailwind primitives were retained.

## Reference review

The live Bevel home page was opened and visually reviewed at desktop width. Its public composition uses a capsule header, a large display statement, a restrained CTA, generous intervals, and product evidence near the introduction. The current SottoLink landing uses its own checkout and ledger pairing as the focal product view. A separate evidence section shows the verified Testnet transaction. The checkout structure emphasizes a dedicated order summary and a single review action. [Bevel](https://www.bevel.health/) · [Landingfolio checkout references](https://www.landingfolio.com/inspiration/post/checkout-page)

## DoItWell audit and polish — 26 December 2026

**Mode:** Audit and polish, preserving the Bevel-inspired white, cloud and charcoal direction. Reviewed the live public hero and an isolated seeded Next.js app at 360, 768 and 1440px with Playwright. Used the current DoItWell catalog's Laws of UX (Fitts's law and chunking) and Checklist Design as evaluation lenses, with native React/Tailwind and HTML controls rather than a new UI dependency.

- Workspace header: 360px baseline had 368px document width across merchant routes; the mobile layout now shortens the visible network badge without losing its full accessible label, reserves safe-area space, provides a keyboard skip link and uses tablet-friendly bottom navigation below 1024px.
- Dashboard: compact two-column metrics on mobile, accurate rolling-24-hour label, role-aware refund/create controls and readable recent-invoice summaries. Invoice history and ledger use task-focused mobile cards instead of off-screen tables; table scroll regions are named and keyboard focusable. Invoice detail also exposes mobile line-item totals.
- Invoice composer: human-readable percentage input (still serialized as exact basis points), stable field identifiers, clear first-use guidance, and a link to the known saved invoice when publish fails, avoiding an additional draft from an immediate retry. Unknown create-request outcomes still require careful reconciliation, not automatic retry. Accountant navigation no longer offers invoice creation; API authorization remains unchanged.
- Checkout: mobile amounts wrap, status/error feedback is announced, and initial quote countdown waits until hydration to avoid differing server/client countdown text. No payment, signing, indexer or settlement logic was changed. Receipt remains a read-only ledger-backed view.
- Public entry: direct link to the previously recorded Testnet transaction. No new claims about mainnet, live FX, wallets or payment support.

All visual captures use a fictional local database including synthetic ledger events; they are not evidence of real payment or a deployed release. No third-party design runtime, remote assets or new dependency was introduced.

## Signal & Settlement visual system
See [the route blueprint](docs/doitwell/redesign.md) for the full redesign plan and research. The same SottoLink name and cloud-blue/charcoal identity now uses an original linked-orbit mark, a cohesive vector icon family, deep midnight workspace navigation, a pearl-blue workbench, and finely layered surfaces. Public hero artwork is an original CSS/SVG illustration of invoice matching. Motion is bounded and functional: quick page and control transitions, a finite hero reveal, explicit status feedback and reduced-motion handling. No decorative animation delays any financial action. No third-party UI runtime or stock art is introduced.

### Current foundations (supersedes earlier token details)

| Role | Value / rule |
|---|---|
| Canvas | `#F7F9FD`, pearl-blue workspace; public gradients are task introductions only |
| Surface | `#FFFFFF`; cloud `#EAF0FD` for metrics and inset summaries |
| Ink / midnight | `#1C273F` body; `#17264A` primary controls, linked-orbit mark and navigation |
| Accent | `#304ECC` for links, active controls, focus rings; never color-only state |
| Muted / borders | `#53627C` secondary text; `#DBE3F2` separators |
| Semantics | success `#2F6B4F`, warning `#8A5A14`, danger `#9B2C2C`, explicit labels |
| Gradient | layered periwinkle/blue-to-champagne on public and featured workspace heroes; midnight navigation and primary action gradient |
| Elevation | subtle shared card shadow `--shadow-card`; hero/foreground floating panels use `--shadow-preview`; no heavy blur on form text |
| Typography | system grotesque, 43-86px responsive public display, 32px workspace title, 16-20px headings, 13-16px body, 10-12px metadata; tabular numerals |
| Rhythm | 4px base; 12/16/24px component spacing, 28-48px major intervals; panels 24px, controls 12-14px, badge pills |
| Layout | 360/768 phone/tablet dock, >=1024 sidebar; max workspace width 1440px; desktop data tables and mobile record summaries; safe-area aware footer |

**Identity:** original two-link monogram in `apps/web/components/BrandIcon.tsx`, drawn directly in SVG (no outside image license). Clear space at least 8px, min display 32px, never squash. Pair with SottoLink wordmark; no name migration. Icons share 24px view box and 1.7px stroke, 19px mobile navigation, 20px desktop, larger at illustrative points. Keep icon labels for actionable controls and use `aria-hidden` for decorative glyphs. Original public hero trace uses SVG and CSS, not a claim about an actual transfer.

**Components:** `packages/ui/src/index.tsx` owns cards, buttons, links, status badges, money, headers, inputs, fields, notices, stats and empty states. `apps/web/components` owns route-specific controls; native form inputs, menu disclosure, keyboard focus and native browser behavior remain. Buttons have 44px minimum target, clear filled primary vs bordered secondary vs danger, pressed/hover/focus-visible/disabled states. Field errors and success notices are announced; exact transaction evidence stays visible. Confirmations for cancellation and refund actions show what will happen before executing; pending actions are disabled. Destructive actions never animate before execution. Empty states show guidance, not fabricated sample metrics. No new tooltips are needed for labeled controls; icon-only decorative glyphs are hidden.

**Motion:** `sl-control` 130ms press and 150ms visual transition, `sl-page` 210ms entrance, `sl-feedback` 180ms reveal, open disclosure 160ms, finite 2.4s ambient hero and 1.6s connector trace. `sl-skeleton` is a shimmer only while loading; accessible status text accompanies it. `prefers-reduced-motion` removes transforms and animations, leaves the information and active controls intact. Pending balances and transactions are never represented as settled until the app's actual confirmed state changes.

**Copy:** plain language, Ghana cedis shown explicitly, displayed/received/applied distinguished, quote source and Testnet network explicit, no claims of live FX, automatic real-money settlement, payouts or mainnet. The public proof link is existing verified testnet evidence; local QA screenshots contain fictional ledger fixtures and must never be reused as live proof.

### Editorial refinement after review (historical: gradient rule superseded below)
User feedback rejected repetitive network badges and pervasive violet/blue gradients. Use warm-paper canvas `#F8F9F7`, white surfaces, ink `#17222B`, deep charcoal `#15222E`, restrained blue `#1C639E`, cool neutral inset `#F2F5F5` and border `#DEE4E4`. Limit tinted surfaces to intentional hierarchy (landing illustration and highlighted settled metric); eliminate chromatic gradients in headers, navigation, primary controls, cards and footer. Preserve subtle shadows, original linked mark, product diagram and bounded connector/interaction motion. The neutral loading shimmer is the only remaining gradient effect. Network name appears in the actual checkout, signing review, receipt, settings, and recorded ledger proof where it matters; it is plain factual copy, not decorative badges repeated in public, login, sidebar, header or dashboard. Existing true status badges (paid, pending, exceptions, etc.) remain.


### Tonal gradient refinement (latest)
Restore atmosphere without repeating the rejected purple treatment. Keep the editorial warm-paper, ink and blue identity; create dimensional light using mineral blue, sea-glass and warm paper. The landing hero, illustration, final CTA and dark footer receive distinct directional blends. Authentication and checkout/receipt headings share a calmer wash; the merchant workspace has a shallow background wash, navy-to-petrol navigation, subtly graduated featured headers and summary cards, and ink action buttons. Tables, editable inputs, dialogs, normal data cards and semantic badges remain on clear solid surfaces. Use the shared CSS gradient tokens, rather than unrelated one-off colors. All gradients are static and decorative: they communicate no status and require no animation, asset or network request. Keep the existing test network disclosure constraints and all working behavior.

### Adaptive navigation and focus
Desktop workspace starts with a 72px icon rail. Hover (fine pointer only) or keyboard focus expands it to 248px as an overlay, so working content does not jump. The persistent “Keep navigation expanded” toggle reserves the full sidebar width when pinned; preferences remain local to the browser. Route selection transfers focus to the workspace, and Escape returns keyboard focus there from the unpinned overlay. Every link keeps a text accessible name, active-page semantics and at least a 44px target. On mobile, the dock slides out after 64px of accumulated downward scroll, returns after 20px in the other direction or near the top, and retains a persistent 44px reveal button while hidden. An open More menu or focus inside the dock prevents automatic hiding; hidden navigation is inert. Explicit reveal returns focus to the active destination (or menu), resize and route changes reveal the dock, and reduced motion disables the visual transition. No permissions or destination routes change.

### Editorial public-page direction (latest)
The public landing is now a visually distinct editorial experience grounded in the established payment brand. A full-bleed dark petrol field uses original SVG invoice-routing linework and a finite decorative pulse (under five seconds); the main headline pairs locally hosted Space Grotesk with Fraunces italic. Warm paper, mineral blue, sea-glass, petrol, and muted champagne support contrast and hierarchy rather than purple glow. The three-stage interactive payment trail models invoice, checkout review and matched ledger example using selectable buttons and live text, with no actual payment calls. Each selectable stage remains explicitly illustrative, including the matched example; the separate evidence receipt links to the existing recorded transaction. The page tells the full product story with a printed reconciliation plate, process timeline, capability rows, team roles, evidence receipt, FAQ, CTA and large editorial wordmark footer. Cards and route information stay legible rather than being covered by artwork. Public navigation becomes compact on downward scroll (expands near top, on upward scroll, hover/focus or when the menu is open); menu closes outside and by Escape. All motion honors reduced motion, and the page does not require remote font or asset downloads. Self-hosted Latin subsets use original Space Grotesk and Fraunces SIL OFL 1.1 licenses in `apps/web/public/fonts`; checkout and merchant workspace keep their established application typography.

### Persona workflow resilience (29 December 2026)

Invoice composition preserves private unsaved fields only in the authenticated
workspace layout; internal page actions use client navigation. Refresh/closing
warns before discarding unsaved private fields, and the composer explains how
to save a server draft instead. POS holds only bounded, nonsensitive cart
items in tab-scoped storage namespaced to the current authenticated session
and store. Successful checkout or sign-out clears that work, and a changed
session must reload. A restored cart with a changed catalog item must be
reviewed before checkout. Ambiguous request responses prompt history review
rather than automatic retries. Invalid invoice fields report precise errors,
totals are unavailable until valid, and only a positive valid invoice can be
published. Closed payment links no longer show instructions for sending money.
Role descriptions reflect existing permissions; no refund authority was added.
