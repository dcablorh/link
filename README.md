# SottoLink

**Merchant invoicing, cashier POS, and deterministic payment reconciliation on Stellar Protocol 30 using CAP-84 `W...` muxed contract addresses.**

SottoLink lets merchants price goods in local currency (e.g. GHS), lock time-bounded settlement quotes, and route every invoice to its own deterministic CAP-84 `W...` address derived from a single on-chain Soroban routing contract (`SottoLinkRouter`) and the invoice sequence number—eliminating memo errors while reconciling exact, partial, overpaid, late, wrong-asset, and duplicate payments automatically.

## Live Stellar Testnet Proof

- **Routing Contract (`SottoLinkRouter`):** [`CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U`](https://lab.stellar.org/r/testnet/contract/CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U)
- **Disclosed Testnet USDC SAC:** [`CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF`](https://lab.stellar.org/r/testnet/contract/CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF) (Issuer: `GBB5JONPBT6JZROIU4Q2GP7VIBSK34YHHZC4NQ3JP4L2SQSWXEZ3YSCR` — test asset, not Circle USDC)
- **Live CAP-84 `W...` Payment (Invoice #1):** [`5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1`](https://stellar.expert/explorer/testnet/tx/5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1) (Ledger `6445242`, destination `WDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYRECAAAAAAAAAAAAFCJ6`)
- **Full On-Chain Lifecycle Proof (Ledgers 6445241–6445246):** `init`, CAP-84 `W...` SAC transfer, `register_invoice`, `pay_invoice`, `refund`, and `sweep` — all documented in [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md).

## Architecture

```
contracts/sottolink   Soroban Rust contract (SottoLinkRouter: init, register_invoice, pay_invoice, refund, sweep, update_settlement)
packages/domain       Pure integer-money domain engine (BigInt GHS & 7-dec asset math, invoice state machine, FX quote lock/expiry, reconciliation, RBAC & cashier refund delegation)
packages/stellar      CAP-84 W... encoder/decoder, Protocol 30 CAP-67/CAP-84 SAC transfer event parser (handling to_muxed_id map payloads), CAP-88 ms timestamps
packages/db           PostgreSQL / PGlite schema, serialized transactions, idempotent ledger_events unique index, receipts, daily reports, scoped API keys, HMAC webhooks
packages/ui           Shared React UI primitives and money formatting components
apps/web              Next.js 15 App Router merchant console (Dashboard, Invoices, POS, Catalog, Payments, Exceptions, Refunds, Reports + CSV, Settings, Developers, public /pay/[token] & /receipt/[token])
apps/worker           CLI worker for migrations, demo seeding, Soroban RPC indexing, webhook delivery, refund confirmation, and invoice expiry
scripts/              Live Testnet deployment + CAP-84 verification (deploy-testnet.ts) and PGlite E2E lifecycle demo (demo-e2e.ts)
```

## Quickstart (Local)

```bash
pnpm install
cp .env.example .env.local
# Leave DATABASE_URL empty to use embedded PGlite at ./.pglite
pnpm db:migrate
pnpm seed
pnpm dev
```

Open `http://localhost:3000` and sign in with any seeded demo account (password `sottolink-demo`):
- Owner: `owner@sottolink.test`
- Cashier: `cashier@sottolink.test`
- Accountant: `accountant@sottolink.test`

## Verification & Tests

```bash
pnpm test                                                          # 58 Vitest tests across domain (28), stellar (12), db (14), web (3), worker (1)
pnpm typecheck                                                     # Strict TypeScript check across all 6 workspace packages
pnpm --filter @sottolink/web build                                 # Production Next.js build (all pages & API routes)
pnpm contract:test                                                 # 6 Soroban Rust unit tests in contracts/sottolink
pnpm --filter @sottolink/worker exec tsx ../../scripts/demo-e2e.ts # Full PGlite E2E reconciliation + refund + report verification
```

## Honest Disclosures & Current Limitations

We keep a strict claim-parity boundary between what is literally implemented in code and what is deferred:

- **FX quote rate is a disclosed fixture:** Quotes use `FX_RATE_SCALED` (default `0.085` USDC/GHS) with locked expiry and explicit customer refresh consent; it is **not** a live on-chain or external FX oracle.
- **Testnet USDC is a disclosed test asset:** The deployed Testnet SAC is a custom test issuer created for Testnet verification, not Circle USDC.
- **Passkey / sponsored wallet checkout is not implemented:** `/pay/[token]` provides a CAP-84 `W...` address, server-rendered QR code, and SEP-7 `web+stellar:pay` link; customers pay from a Stellar wallet or CLI/SDK.
- **Webhook retries require running the worker:** `apps/worker` implements HMAC-SHA256 signing, replay-window verification, and `webhooks-once`, without a built-in cron daemon (run via system scheduler or `pnpm worker`).
- **In-app Testnet refund payout is gated:** Automatic payout submission from the web UI requires `ENABLE_TESTNET_PAYOUTS=true` and `REFUND_PAYOUT_SECRET` and targets classic `G...` accounts; production deployments expect merchant wallet signing or direct `SottoLinkRouter::refund` invocation.
- **Local settlement rail (SO-14) and recurring billing:** Not implemented in this release.

See [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md), [`docs/COMPATIBILITY.md`](docs/COMPATIBILITY.md), and [`docs/BUILD_STATUS.md`](docs/BUILD_STATUS.md) for full details.
