# SottoLink

**SottoLink helps a shop send invoices and take payments, and it matches each payment to the right invoice on its own.**

A shop can price its goods in local money, such as Ghanaian cedis (GHS). Each invoice gets its own payment address, so the customer does not have to type a memo or reference number. When money arrives, the app checks it against the invoice and marks it as paid in full, partly paid, overpaid, late, paid in the wrong currency, or paid twice. Anything that does not match goes to a list for a person to review.

The payment addresses are special Stellar addresses that start with `W...`. They all point to one shared program on Stellar (called `SottoLinkRouter`), and the number inside each address tells the app which invoice the payment is for.

## Live app

- **Web app:** [https://sottolink.vercel.app](https://sottolink.vercel.app) (backed by a persistent PostgreSQL database)

## What was checked on the Stellar test network

The test network is a practice copy of Stellar. No real money is used.

- **Shared payment program (`SottoLinkRouter`):** [`CDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSECVU`](https://lab.stellar.org/r/testnet/contract/CDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSECVU) (build fingerprint `72d5f10804ad3cce1998b7418b6189068e1ac263c2fcc8f242cf2be35f31a54c`, matching the current code including the refund error-order check)
- **Test dollar token used for payments:** [`CAENQVCMJEJG7ZJKLWGBFXJVFG6R6763MKXYCEG5NGCPZYWYADD5VTQZ`](https://lab.stellar.org/r/testnet/contract/CAENQVCMJEJG7ZJKLWGBFXJVFG6R6763MKXYCEG5NGCPZYWYADD5VTQZ) (issuer: `GCZ2KB2PPQRYDHKNQS3VIG6BIDYSDRYM7OMB5GZZP4ZWMSP3GHWTKZYH`. This is a test token we made, not Circle USDC.)
- **Real payment to the `W...` address of Invoice #1:** [`6e6b2ad6dfed4b2ac9fb7c694a33c293f65f7bf96bff491fc1b358fff8ee7aa6`](https://stellar.expert/explorer/testnet/tx/6e6b2ad6dfed4b2ac9fb7c694a33c293f65f7bf96bff491fc1b358fff8ee7aa6) (ledger `6492242`, sent to `WDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSEAAAAAAAAAAAAHYME`)
- **Full run on the test network (ledgers 6492241 to 6492246):** setting up the program (`init`), a payment to a `W...` address, recording an invoice (`register_invoice`), paying an invoice (`pay_invoice`), a refund (`refund`), moving the money to the shop's account (`sweep`), and checking that an oversized refund returns "refund too large" (`Error(Contract, #7)`) before checking the remaining balance. All of these are listed in [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md).

## What is in this repository

```
contracts/sottolink   The shared payment program on Stellar, written in Rust (SottoLinkRouter: init, register_invoice, pay_invoice, refund, sweep, update_settlement)
packages/domain       The money rules: exact amounts in whole units (no rounding errors), invoice status changes, price quotes that expire, matching payments to invoices, and who is allowed to do what (owner, cashier, accountant), including letting a cashier issue refunds
packages/stellar      Builds and reads the W... payment addresses, reads payment records from Stellar (including the newer record format that carries the invoice number), and reads ledger times down to the millisecond
packages/db           The database layout (PostgreSQL or the built-in PGlite), safe saving so no payment is counted twice, demo data, and daily reports
apps/web              The website for shops and customers: invoices, cashier screen, customer payment page (/pay/[token]), public receipts (/receipt/[token]), payments, review list, refunds, daily reports, and settings
apps/worker           The background tool that reads new Stellar payments and sends signed notices to other apps
scripts               Test network setup and verification scripts (deploy-testnet.ts, demo-e2e.ts)
```

## Try it on your computer

```bash
pnpm install
cp .env.example .env.local
# Set APP_SECRET in .env.local to any random text of 32 or more characters
# Leave DATABASE_URL empty to use the built-in database (PGlite) at ./.pglite
pnpm db:migrate
pnpm seed
pnpm dev
```

Open `http://localhost:3000` and sign in with any demo account (password `sottolink-demo`):
- Owner: `owner@sottolink.test`
- Cashier: `cashier@sottolink.test`
- Accountant: `accountant@sottolink.test`

## How a payment moves through SottoLink

1. The shop creates an invoice in GHS (or another local price). The app works out the USDC amount with a locked, expiring quote.
2. The invoice gets its own `W...` payment address. The customer opens the payment link or scans the QR code.
3. The customer pays from a Stellar wallet. The app prepares the exact transfer (amount, destination, fee) and the wallet signs it.
4. The app or worker reads the confirmed payment from Stellar, checks the amount and invoice number, and marks the invoice paid, partly paid, or sends it to the review list.
5. A receipt is created from the payment record, and the shop sees it in Payments and the daily report.

## Checks and tests

```bash
pnpm test                                                          # 58 tests: domain (28), stellar (12), db (14), web (3), worker (1)
pnpm typecheck                                                     # Checks the TypeScript code in all 6 parts of the project
pnpm --filter @sottolink/web build                                 # Builds the website the way it runs live (all pages and API routes)
pnpm contract:test                                                 # 6 tests for the Stellar payment program in contracts/sottolink
pnpm --filter @sottolink/worker exec tsx ../../scripts/demo-e2e.ts # Full demo run: matching payments, a refund, and the report
pnpm test:e2e                                                      # Browser checks (needs the built website running on port 3000)
```

## What is simulated or not built yet

We only claim what the code really does. Here is what is not real or not finished:

- **The exchange rate is a fixed sample value.** Price quotes use `FX_RATE_SCALED` (default `0.085` USDC per GHS). A quote expires after a set time, and the customer must agree before a new quote is used. The rate does **not** come from a live price source.
- **The test dollar token is not Circle USDC.** It is a test token we created for checking the app on the test network.
- **Paying with a passkey, or having someone else pay the network fee, is not built.** The payment page (`/pay/[token]`) shows the invoice's `W...` address, the exact amount, a QR code, and a wallet button that asks a browser wallet to sign the prepared transfer. Signing was verified on the test network through `/api/pay/[token]/prepare` with a funded test keypair; signing through a browser wallet extension has not been checked yet. Customers can also pay with Stellar's command-line or developer tools.
- **Notices to other apps are only retried while the background tool is running.** `apps/worker` signs these notices and checks them for repeats, and it has a `webhooks-once` mode. It does not run on a timer by itself, so it needs a system scheduler or `pnpm worker`.
- **Refunds paid out from the website on the test network are switched off by default.** To turn them on, set `ENABLE_TESTNET_PAYOUTS=true` and `REFUND_PAYOUT_SECRET`. They only go to normal Stellar accounts that start with `G...`. For real use, the shop would sign the refund from its own wallet, or call `SottoLinkRouter::refund` directly.
- **Paying out to local money (SO-14) and repeat billing are not built in this version.**

See [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md), [`docs/COMPATIBILITY.md`](docs/COMPATIBILITY.md), and [`docs/BUILD_STATUS.md`](docs/BUILD_STATUS.md) for full details.
