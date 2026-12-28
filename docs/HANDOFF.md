# SottoLink — handoff notes

Last updated: 28 December 2026. Branch `master`, remote `origin` = https://github.com/dcablorh/link.git

## Where things stand

All the main merchant screens, the Stellar payment reader and the shared payment program work and
are tested. Details are in [BUILD_STATUS.md](BUILD_STATUS.md), with testnet proof in
[STELLAR_2026.md](STELLAR_2026.md).

Three things to know before picking this up:

1. **Contract test toolchain.** `contracts/sottolink/rust-toolchain.toml` selects the stable Rust
   toolchain because `soroban-sdk` 30.1.0 needs a newer compiler than 1.88. Run
   `pnpm contract:test`.
2. **The deployed contract matches source.** `SottoLinkRouter` was rebuilt with `soroban-sdk 30.1.0`
   and redeployed to Testnet at `CDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSECVU` with the
   refund error-order fix verified live (`Error(Contract, #7)`). The live Vercel app is wired to
   this contract and backed by persistent PostgreSQL.
3. **Wallet extension signing is unverified.** The checkout prepares a transaction the browser
   wallet can sign; it was verified via `/api/pay/[token]/prepare` with a funded test keypair on testnet. A live check with a wallet
   extension (for example Varial) is the next honest proof to get.

## Run it locally

```bash
pnpm install
cp .env.example .env.local   # add any value for APP_SECRET (32+ characters)
# leave DATABASE_URL empty to use the built-in database at ./.pglite
pnpm db:migrate
pnpm seed
pnpm dev
```

Open http://localhost:3000 and sign in with any demo account (password `sottolink-demo`):
`owner@sottolink.test`, `cashier@sottolink.test`, or `accountant@sottolink.test`.

The demo store has products, invoices, payments, exceptions and a report. The built-in database
folder is shared by all packages, so `pnpm seed` and `pnpm dev` open the same data.

## Background work

- `pnpm worker` reads confirmed Stellar payments and sends signed notices to other apps.
- `pnpm --filter @sottolink/worker exec tsx ../../scripts/demo-e2e.ts` runs a full demo on the
  built-in database: three invoices, a part payment, a duplicate payment record, a refund and a
  report.

## Still open

- Check wallet extension signing live on testnet.
- Let the worker run on a schedule instead of by hand.
- Repeat billing, a public SDK with delivery logs, and mobile-money payouts (needs a licensed
  partner).

## Notes for whoever edits the code next

- Money is stored in whole units (GHS cents, or 7-decimal Stellar amounts), never as decimals.
- The invoice reference is the database number used in the `W...` address for that invoice.
- Changes to data need a session (or an API key) and the right role. Browser requests also send the
  `x-csrf-token` header, which the web client adds automatically.
- The exchange rate is a sample value (`FX_RATE_SCALED`). Say so anywhere it is shown.
