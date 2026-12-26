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
