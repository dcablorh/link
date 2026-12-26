# SottoLink / Signal & Settlement — full UI redesign

## Product truth and direction
SottoLink helps Ghanaian merchants issue GHS invoices, open checkout and match finalized Stellar Testnet payments. The owner, cashier and accountant have distinct permissions. It is not a live fiat remittance or mainnet product. Visual baseline: the 17-route screenshot pass at 360/768/1440px was functional but looked generic: plain letter-in-circle mark, undifferentiated panels, restrained hero, text-only navigation and repetitive empty states. The user requests custom icons/components, animated background, gradients/shadows and every page redesigned. Keep name, current white/cloud/charcoal palette and blue accent; upgrade the placeholder letter mark to an original linked-orbit icon. No changes to payments, auth, databases, policy or product commitments.

## Research and adaptation (26 December 2026)
- [Stripe Invoicing](https://stripe.com/invoicing): public overview emphasizes collection and reconciliation together; adopt a connected invoice-to-ledger story and clear primary action, not Stripe branding or unsupported payment methods.
- [Square estimates](https://squareup.com/help/us/en/article/7215-create-an-estimate-online): permission-dependent actions and customer/lines/payment schedule grouping; adopt explicit stages and role-aware controls without inventing estimates or deposits.
- [Shopify POS](https://www.shopify.com/pos/features): product/cart and staff workflows are distinct; favor fast product selection, shift state, and obvious review. No new hardware/inventory claims.
- Existing [Bevel](https://www.bevel.health/) visual reference reviewed previously and 17 rendered SottoLink routes reviewed directly in the preceding pass. Keep editorial hero hierarchy but use original blue orbital ledger diagram and digital receipts as the focal motif. Reference docs are public product claims, not proof of our functionality; authenticated competitors not inspected.
- Current DoItWell snapshot: `687e7e6`, 194 entries; newest Senly billing infrastructure reviewed as a reference only (no new billing integration or dependency). Native React/Tailwind first, [Emil Kowalski's motion principles](https://emilkowal.ski/ui) for quick, purposeful transitions, [Fitts's Law](https://lawsofux.com/fittss-law/) for tap targets. Do not install any runtime or borrow proprietary graphics. Original vector icon paths and CSS gradient artwork are generated in code.

## Experience system
Signal & Settlement: crisp pearl-blue workbench, deep midnight navigation, cobalt emphasis and champagne highlight on public hero. Layered surfaces use soft diffuse shadows sparingly. The intersecting-link mark illustrates invoice/transfer connection; one stroke family for navigation and semantic feedback. Keep system grotesk, weight 500/600/700 with tabular money figures; use 4px grid, 12/16/24px spacing, 16-24px panels. Contrast and role/action labels remain textual. Desktop navigation sticky, grouped by workflow; mobile icon and text dock preserves every permitted route. All interactive controls have visible focus, active, disabled, pending and error treatment. A 160-220ms opacity/translate entrance is limited to each page; 130ms press feedback, 180ms disclosure, finite ambient hero animation; reduced motion removes transforms/animation. Financial confirmation never waits for animation; loading announces state, skeletons do not assert values. Public status pages have separate loading/unavailable states.

| Route | Composition and interaction goal |
|---|---|
| Landing | Connected invoice and ledger hero art, visible Testnet label, product CTA, steps and verifiable evidence |
| Login | Branded split visual and clear selected demo role; pending/error validation |
| Dashboard | Engaging overview with signal-focused metrics, recent work, direct actions |
| Invoices | Status chips and mobile summaries, desktop accessible table, clear empty/filter states |
| New invoice | Grouped form, line item cards, preview summary, exact percentage tax and saved-draft recovery |
| Invoice detail | Summary, line-item breakdown, QR payment link, quote, ledger/receipt sections |
| POS | Distinct shift, keypad, product/cart and checkout feedback |
| Payments | Received vs applied, underlying asset and transaction details, ledger evidence |
| Exceptions | Clear actionable queue and closed section; no faux success |
| Refunds | Permission-aware workflow; explicit amount and approval status |
| Catalog | Product management and real add/archive actions |
| Reports | Clear daily summary and export, readable scrollable results |
| Settings | Visible store, network, asset and pending configuration limitations |
| Developers | Scoped keys, disclosure and revoke confirmation; no fabricated webhooks |
| Checkout | Merchant identity, invoice summary, exact quote and wallet review, pending/paid/invalid states |
| Receipt | Read-only settlement, exact asset and amount, transaction proof |

## Shared-state gate
Buttons, links, fields/labels, nav, pills, badges, cards, list and tables, details, feedback, loading and errors use one design language. Existing inline confirmation flows are preserved and explicitly distinguish pending from verified. Test scope at 360, 768, 1440px using local fixtures, including keyboard/touch, role boundaries, reduced motion, hydration and quote expiration. Real wallet signing or real payment is excluded.

### Implementation status
All 17 route states in the screenshot inventory are implemented on the review branch, with shared component and navigation treatment, original vectors, loading/route-error components, bounded motion and responsive grids. The second checkout screen is a paid-state sample. The app has no separate onboarding or profile route; no fictional feature was added to satisfy a checklist. Special cases still require test coverage: real wallet extension signing, payout execution, actual onchain verification during checkout, production deployment and physical phone QA. Images use a local synthetic ledger record, not a real payment.

### Public-page expansion (after feedback)
The first hero-and-three-cards version was rejected for being too short and underspecified. Replaced it with a complete product story: a reason-to-care hero with connected invoice/ledger illustration, problem and reconciliation states, four-step workflow, six capabilities, owner/cashier/accountant roles, verifiable Testnet evidence and limitations, six fact-based FAQs, final CTA and a substantial branded footer. Responsive navigation links directly to each section; the mobile disclosure closes after selection or Escape. The product name remains SottoLink: “Link” is meaningful for invoice-specific addresses; the less self-explanatory “Sotto” is supported by the headline and descriptive positioning rather than a consequential rename. No trademark or availability claim is made.

### Verification snapshot
- 17 rendered route/state screens at 360, 768 and 1440 CSS pixels (51 checks), zero document-level horizontal overflow, no captured browser page errors in the full redesign pass. The expanded landing and mobile report were rechecked at all three sizes, with active quote and missing wallet extension feedback verified on local fixtures. Full-page screenshot PDFs contain all 17 screens on mobile and desktop. No transfer was signed or submitted.
- All six TypeScript workspace checks and 58 existing Vitest tests passed after the major frontend redesign. The initial eight focused merchant browser tests passed, followed by reduced-motion and cancel-dismissal regressions. Expanded landing links and FAQ are covered by the follow-up browser check. See actual run status in the accompanying delivery report; no real device, mainnet or production release sign-off.
- Final expanded landing navigation, FAQ, footer, reduced-motion hero/CTA and keyboard dismissal passed in isolated browser retests (11 distinct focused merchant scenarios passed across completed runs). The invoice cancellation prompt was opened and dismissed with zero cancel requests, and publish-failure recovery retained the single saved draft. Checkout quote expiry/refresh and missing wallet-extension feedback were observed without signing. Final `next build` compiled successfully, type-checked and generated the full route inventory. Browser emulation is not a physical-phone test; actual wallet extension signing, supported mobile payment routes, production provider integrations and deployment still require separate verification.

### Editorial refinement (owner feedback)
Eliminated repetitive Testnet pills and purple wash across marketing and workspace UI. Retained explicit network information for actual payment review, configured settlement, receipts and proof, and honest demo limitations. Replaced palette with restrained neutral surfaces, solid ink navigation/CTA, original link glyph and true-blue accent. No API, settlement, asset or confirmation logic changed.
- Final restrained design regression: 51 route-and-width screen checks (17 at each of 360, 768 and 1440px) showed no document overflow or captured browser page errors. All 13 merchant browser scenarios passed in a single run, including configured local checkout with its explicit network disclosure and wallet-extension-unavailable feedback, review/dismissal, navigation, FAQ, responsive and reduced-motion checks. Both updated screenshot albums were delivered. No actual transfer was signed or submitted.

### Tonal gradients (follow-up)
The user asked to bring gradients back without the earlier purple overload. Introduced shared mineral-blue, sea-glass, paper and navy-to-petrol gradient tokens for hero artwork, campaign sections, footer, sign-in and payment headings, merchant background, navigation, highlighted metrics and primary actions. White tables and form fields remain calm and readable. Checked gradient stops against the existing text colors, with light endpoints adjusted to avoid low contrast. The 17 route states were exercised at 360, 768 and 1440 CSS pixels with no horizontal document overflow or captured page errors. All 13 browser scenarios passed, including the updated gradient presence and network-disclosure regression. Screenshots use fictional local data; no actual transfer or deployment was performed.

The optimized Next.js production build completed successfully, including type checks and all 24 static-generation tasks.

### Adaptive navigation
Applied DoItWell feature and polish guidance: Fitts's law and the existing icon family keep the navigation accessible while reducing chrome. Desktop has a stable collapsed rail that expands as a non-reflowing overlay on pointer hover and keyboard focus; a pin toggle persists the expanded preference. Mobile hides after intentional downward scroll, reappears on upward motion or the persistent reveal button, and never hides with an open menu or focused dock. Escape restores focus. Native React and CSS transitions (200ms) avoid added runtime dependencies. Both focused browser checks passed, including hover/focus, persistent pin, scroll thresholds, open menu protection and reduced-motion handling.
