# SottoLink — what is built and how it was checked

Updated 28 December 2026. This page says exactly what works, what was tested, and what is still
missing. Words used below:

- **tested** — automated tests pass for this part.
- **live on testnet** — it ran against the real Stellar test network (practice network, no real money).
- **built** — the code and screens exist, but it has not been proven end to end.
- **not started** — no code yet.

## Feature status

| ID | Feature | Status | What was actually checked |
| --- | --- | --- | --- |
| SO-01 | Shop setup, wallets and roles | tested | Demo data creates the shop, store and three users. Only the owner can change the payout wallet. Inviting people by email is not built. |
| SO-02 | Creating invoices | tested | Line items, tax, discounts and totals in whole units are tested. A sent invoice cannot be edited in place. |
| SO-03 | Payment links and QR codes | live on testnet | Each invoice gets a `W...` address with its own invoice number. A real test-net payment to one of these addresses was matched to the right invoice (ledger 6492407). The payment page shows the amount, a QR code and a copy button. |
| SO-04 | Price quotes (GHS to USDC) | tested | Quotes lock for a short time, expire, and only refresh when the customer agrees. The exchange rate is a fixed sample value, not live market data. |
| SO-05 | Customer payment page | tested | Works on phones and desktops. Shows the amount, expiry, wallet options and clear status. Paying with a passkey or having someone else pay the fee is not built. |
| SO-06 | Checking payments on Stellar | live on testnet | The app reads confirmed Stellar payments, including the newer record format that carries the invoice number, and refuses to count the same payment twice. |
| SO-07 | Matching payments to invoices | tested | Full payment, part payment, overpayment, late payment, wrong currency, unknown reference and repeat payments are all covered. Anything that does not match goes to a review list. |
| SO-08 | Refunds | live on testnet | Only the owner can approve a refund, and refunds can never add up to more than was received. A cashier can be allowed a refund limit that expires. A live contract refund ran on testnet (ledger 6492410). |
| SO-09 | Receipts and notifications | tested | A receipt is only made after the payment is confirmed on Stellar. Receipt pages hide private customer details. Notices to other apps are signed and checked for repeats. |
| SO-10 | Cashier screen (POS) | tested | Fast amount entry, product search, cart, shift open/close and a payment screen. Offline, the screen never says a payment is confirmed. |
| SO-11 | Catalog and repeat billing | partly built | Products can be added and archived. Repeat or subscription billing is not built. |
| SO-12 | Daily reports | tested | The daily report matches the payments and refunds in the database, uses the shop's own day boundaries, and downloads as a CSV file. |
| SO-13 | Developer tools | partly built | Owners can create and revoke limited API keys; each key is shown once. Webhook signing is tested. A public SDK and delivery logs are not built. |
| SO-14 | Cash out to mobile money or bank | not started | Needs a licensed local partner. GHS prices shown in the app are display prices only and are **not** mobile-money settlement. |
| SO-15 | Shared payment program on Stellar | live on testnet | The Rust program (`SottoLinkRouter`, built with `soroban-sdk 30.1.0`) is deployed at `CCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAHI` and ran a full run: set up, pay, register invoice, pay invoice, refund, move money to the shop, and over-refund error-order check (`Error(Contract, #7)`) across ledgers 6492406–6492411. Its 6 Rust tests pass. |

## Latest checks (28 December 2026)

- **Unit and database tests:** 58 passed — money rules 28, Stellar helpers 12, database 14,
  web helpers 3, worker 1.
- **Contract tests:** 6 of 6 Rust tests pass with `pnpm contract:test`.
- **Type check:** no errors across all six parts of the project.
- **Website build:** production build succeeds.
- **Browser checks:** 7 of 8 passed in Edge against the production build. The one skipped check is
  the checkout wallet test, which only runs when a contract address is configured.
- **Testnet:** Stellar's test network reported Protocol 30. A live 8.50 test USDC payment
  (100.00 GHS invoice) prepared by `https://sottolink.vercel.app/api/pay/[token]/prepare` and
  signed with a funded test keypair reached ledger `6492430`
  (`3689db3d21c2bfc5bb283081755b978eb9644b0b26871866a0296dce198639fa`), auto-indexed to `paid`
  in persistent PostgreSQL, and produced live receipt `rcpt_UPZULQ43E9969226ZRFRF2MBXE` (HTTP 200).
  The full contract run (ledgers 6492406–6492411 + over-refund error-order check) is listed in
  [STELLAR_2026.md](STELLAR_2026.md).

## Notes and limits

- **Live database on Vercel:** the live web app at `https://sottolink.vercel.app` uses a
  persistent PostgreSQL database (`DATABASE_URL`), so created invoices and payments persist across
  serverless requests. Local development still defaults to PGlite when `DATABASE_URL` is unset.
- **Wallet signing in the browser:** the payment page builds a Stellar transaction and asks the
  wallet to sign it. Signing on testnet was verified via `/api/pay/[token]/prepare` with a funded test keypair. Signing through a
  browser wallet extension has not been checked yet.
- **The exchange rate is a sample value** (`FX_RATE_SCALED`, default 0.085 USDC per GHS).
- **The test dollar token is ours**, not Circle USDC.
- **Background jobs need to be run:** the worker reads payments and sends notices; it is started
  with `pnpm worker` and does not schedule itself.
- **Refund payouts from the website are off by default** and go only to normal `G...` accounts when
  switched on.

See [HANDOFF.md](HANDOFF.md) for setup notes, [STELLAR_2026.md](STELLAR_2026.md) for Stellar
evidence and [COMPATIBILITY.md](COMPATIBILITY.md) for versions and limits.

## Persona QA fixes (29 December 2026)

- All 84 unit tests pass across web, domain, Stellar helpers, database and worker
  (26 new workflow checks). TypeScript checks pass in all six packages, and the
  production Next.js build succeeds.
- The local disposable-database browser checks cover disabled invalid invoice
  submission, exact invoice arithmetic, private unsaved fields across workspace
  navigation and session isolation; POS SKU search, unique quick-sale controls,
  retained cart after navigation/reload and logout isolation at 360px; and
  cancelled invoice payment controls plus accountant report labels.
- The production-build invoice regression passed; POS and cancellation checks
  also passed against the development build. Run the persona suite only with a
  disposable local database and explicit `SOTTOLINK_PERSONA_DISPOSABLE_DB=1`.
- No live payment, invoice publication, refund, or production data mutation was
  performed for these fixes; live deployment is a separate verification step.

### Follow-up persona polish (29 December 2026)

- Keyboard removal of an invoice line moves focus to the adjacent remaining
  description; catalog archive actions identify the product and row, and
  invalid name/price fields provide immediate feedback and block submission.
- Web unit tests (29 passed), web typecheck, production build and the added
  isolated production-browser keyboard/catalog regression all passed.
- These checks did not modify the hosted catalog. The separate authorized
  Testnet QA invoice #8 was published, its customer quote verified, and then
  cancelled without payment. New payment could not proceed because the
  custom Testnet token requires provisioning from its existing issuer/holder
  and the browser lacked its supported wallet extension.

### Official Circle Testnet workspace (29 December 2026)

A separate Testnet router was deployed and verified with the canonical Circle
USDC issuer, and a distinct owner/store was provisioned in an isolated local
database. The local app executed three signed Circle Testnet transfers (exact
payment and two parts of a second purchase), reconciled both invoices to paid
with exact receipts, checked duplicate indexing, refused repeat payment on
the paid invoice and refused payment on a separate cancelled QA invoice. Full
transaction hashes and deployment instructions are in [CIRCLE_TESTNET.md](CIRCLE_TESTNET.md).
The hosted legacy shop remains unchanged; its separate Circle workspace needs
explicit host-database provisioning before use.

The source has exact-asset/route scoped indexer cursors, store-level report
asset identity, refund issuer validation and private guest invoice fields
removed. Optional new-invoice cutover activates only when Circle workspace
provisioning exists. All 87 unit/database tests and all six typechecks passed;
production build succeeded. The legacy sample and official Circle test token
are not interchangeable.
