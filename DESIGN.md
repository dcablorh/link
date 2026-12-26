# SottoLink design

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
