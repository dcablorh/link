# SottoLink — Handoff notes

Last updated: 2026-12-24 (evening). Branch `master`, remote `origin` = https://github.com/dcablorh/link.git

## What works right now (verified by tests)

| Package / area | Status | Evidence |
| --- | --- | --- |
| `packages/domain` | Tested | 28 Vitest tests: integer money, invoice totals/tax/discount/tax rounding, state machine, FX quote + expiry, reconciliation (exact, partial, overpay, wrong asset, unknown ref, duplicate, late, CAP-84 W routing), refund cap, cashier delegation, permissions |
| `packages/stellar` | Tested | 11 Vitest tests: CAP-84 `W…` encode/decode (max uint64, invalid ids), W round-trip via `@stellar/stellar-sdk@17.5.0`, SAC `transfer` event decoding to W address, ms ledger timestamps |
| `packages/db` | Tested | 14 integration tests on PGlite (real Postgres WASM): seed, invoice/quote lock+expiry+consent, payment processing (exact, partial, overpay, exceptions, duplicates), refund approval + delegation cap + concurrent requests, reports, webhook signatures, API keys, POS shifts. Also `pnpm --filter @sottolink/db typecheck` passes |
| `packages/ui` | Written | Design tokens/components; needs typecheck via web build |
| `apps/worker` | Written, typechecked | CLI: `migrate`, `seed`, `index`, `index-once`, `webhooks-once`, `confirm-refunds`, `expire`, `smoke` |
| `apps/web` | Partial | Auth/login, dashboard, invoices list, invoice composer, invoice detail, checkout page (`/pay/[token]`), receipt page, payments, exceptions, refunds, API routes for invoices/pay/refunds/exceptions/payments/reports/pos/catalog/shifts/webhooks/api-keys/settings/indexer/qr. **Not yet typechecked/built.** Still missing several pages (see below) |

No commits have included a successful `next build` yet — that is the first task for whoever picks this up.

## Remaining immediate tasks (in order)

1. **Finish the missing pages** (each is a small server page, follow the pattern in `apps/web/app/(app)/exceptions/page.tsx` and refunds):
   - `apps/web/app/(app)/pos/page.tsx` — server page that loads `listProducts`, `getOpenShift` and renders `<PosClient products={...} shift={...} contractConfigured={...} />` from `components/PosClient.tsx` (already written).
   - `apps/web/app/(app)/catalog/page.tsx` — product list + add/archive via `/api/catalog` and `/api/catalog/[id]`.
   - `apps/web/app/(app)/reports/page.tsx` — call `getDailyReport` (last 7 days), render table, link to `/api/reports/daily?format=csv`.
   - `apps/web/app/(app)/settings/page.tsx` — store details, member list + delegation, settlement form (owner only) posting to `/api/settings/store`.
   - `apps/web/app/(app)/developers/page.tsx` — API keys (`/api/api-keys`, DELETE `/api/api-keys/[id]`) and webhook endpoints (`/api/webhooks`), show secrets once, docs snippet.
2. **Run and fix `pnpm --filter @sottolink/web typecheck` and `pnpm --filter @sottolink/web build`.** Expect a few import/typing fixes (e.g. `listPayments` return typing, `view.ts` helper fields, `RefundsClient` payload).
3. **Init env + seed locally:** copy `.env.example` to `.env.local`, leave `DATABASE_URL` empty (PGlite at `./.pglite`), then `pnpm db:migrate && pnpm seed`.
4. **Start the app:** `pnpm dev` → http://localhost:3000. Demo accounts (password `sottolink-demo`): `owner@sottolink.test`, `cashier@sottolink.test`, `accountant@sottolink.test`.
5. **Deploy + wire testnet routing contract (CAP-84):**
   - Rust toolchain was installed with rustup during this session (`~/.cargo/bin`); in a new shell prepend it to `PATH`. Also install `wasm32-unknown-unknown` target and Stellar CLI v30.0.1 (`cargo install --locked stellar-cli --version 30.0.1` or GitHub release binary).
   - `contracts/` is **empty** — the Soroban contract still has to be written (see `AGENTS.md` P0 backlog). Suggested minimal contract: register invoice ids, accept SAC transfers via W addresses, allow owner-authorized sweep; or start with the SAC-transfer-to-W spike described below.
   - Run the CAP-84 spike with the SDK (already proven in unit tests locally): a W address is built with `encodeMuxedContractAddress(contractId, invoiceSeq)` in `packages/stellar/src/addresses.ts`, and a testnet payment to it should be a Soroban `invokeContractFunction` on the asset's SAC with `transfer(from, to=W, amount)` (see `node_modules/@stellar/stellar-sdk` `Operation.invokeContractFunction`; `Asset.contractId(passphrase)` gives the SAC id). Verify the transfer event preserves the W destination, then record tx hash, ledger and resource cost in `docs/STELLAR_2026.md` and `docs/COMPATIBILITY.md`.
   - Set `NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID`, `SETTLEMENT_ASSET_CODE=USDC`, `SETTLEMENT_ASSET_ISSUER` (use a testnet issuer you create; this is a disclosed test asset, not Circle USDC), `STELLAR_TESTNET_SECRET` / `TESTNET_ASSET_ISSUER` in `.env.local`.
   - Testnet funding helper: `packages/stellar` has `fundTestnetAccount` + `buildAndSignPayment`; use them to create issuer/owner/customer wallets, trustlines and fund customers with the test asset.
6. **End-to-end demo script** (`scripts/` + README): create 3 GHS invoices, pay via CAP-84 W addresses (customer wallets), show automatic reconciliation, partial payment, duplicate event handling (replay same tx), unauthorized refund rejection (cashier), owner-approved refund, receipt + daily report CSV.
7. **Remaining feature gaps to document honestly** (do not claim done):
   - Passkey/sponsored checkout (not started; wallet link is SEP-7-style `web+stellar:pay` only).
   - `contracts/` Soroban Rust code, contract tests, `docs/STELLAR_2026.md`, `docs/COMPATIBILITY.md`, ADRs, README, Playwright e2e, accessibility audit, security review, runbooks.
   - Webhook delivery retry loop exists in worker (`webhooks-once`), no scheduler yet (cron/loop wrapper).
   - Refund testnet payout only works to classic `G…` accounts and requires `ENABLE_TESTNET_PAYOUTS=true` + `REFUND_PAYOUT_SECRET`; production flow expects merchant wallet signing.
   - Quote rate is a disclosed fixture (`FX_RATE_SCALED`, default 0.085 USDC/GHS) — not a live oracle. Must be labelled in UI (already is in copy).
   - Local PGlite mode runs the indexer from the web process on checkout status polls (`WEB_AUTO_INDEX`); Postgres deployments should run the worker (`pnpm worker`).
   - `apps/web` first build is unverified; `next lint` script was removed from package.json (no ESLint setup).
   - No GitHub Actions CI workflow yet.

## Important implementation notes / gotchas

- **Secret shield/local placeholders:** none of the committed source files contain real secrets. `.env.local` is gitignored. Do not commit `.env.local`.
- **PGlite transactions are serialized** with an in-process queue in `packages/db/src/client.ts` because PGlite uses one connection; Postgres uses `SELECT … FOR UPDATE` for refund/invoice locks.
- **Money** is always `bigint` in TS and `numeric(39,0)` in Postgres. Invoice totals (`total_minor`) are GHS minor units; received/expected amounts (`expected_asset_minor`, `received_minor`) are asset base units (7 decimals).
- **Invoice reference** is a database sequence (`invoice_seq`) used as the CAP-84 muxed id. Checkout expects payments to `W` = `encodeMuxedContractAddress(invoice.contractId, invoiceSeq)`.
- **Receipts** are created per applied ledger event and have their own opaque public token.
- **CSRF**: session mutations require header `x-csrf-token` equal to the `sl_csrf` cookie. API keys skip CSRF. `lib/client.ts` adds the header automatically.
- **Web auto-index**: `/api/pay/[token]/status` calls `maybeRunIndexer` (throttled to 4s) only when `DATABASE_URL` is unset (PGlite local) or `WEB_AUTO_INDEX=true`.
- **Stellar SDK**: pinned `@stellar/stellar-sdk@17.5.0` (supports Protocol 30 + CAP-84 `muxedContract` addresses / `W` strkey). `packMuxedContract` is not exported from the SDK root; packing (32-byte contract id + big-endian uint64) is implemented manually in `packages/stellar/src/addresses.ts` and verified against `Address.muxedContract`.

## Verification commands run so far

```
pnpm --filter @sottolink/domain test    # 28 passed
pnpm --filter @sottolink/stellar test   # 11 passed
pnpm --filter @sottolink/db test        # 14 passed
pnpm --filter @sottolink/db typecheck   # passed
pnpm --filter @sottolink/worker typecheck # passed
```

Nothing in `apps/web` has been typechecked or built yet.

## Git log at handoff

```
chore: initial monorepo scaffold
chore: fix environment and compose examples
feat: add domain rules and Stellar CAP-84 address support
feat: add database schema, reconciliation and refund services
feat: add web app shell, checkout flow and API routes
feat: add refunds page with owner approval and delegation limits
```
