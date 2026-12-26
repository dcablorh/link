# SottoLink — Handoff & Completion Ledger

Last updated: 2026-12-26. Branch `master`, remote `origin` = https://github.com/dcablorh/link.git

## Completed since initial handoff

1. **All 5 missing web pages built & verified:** `/pos`, `/catalog`, `/reports`, `/settings`, `/developers` (plus `CatalogClient`, `SettingsClient`, `DevelopersClient`), fixed `PosClient.tsx` syntax error, configured Next.js `extensionAlias` for monorepo `.js` TS imports.
2. **Full workspace typecheck, tests & production build passing:**
   - `pnpm test`: **58/58** Vitest tests (`domain` 28, `stellar` 12, `db` 14, `web` 3, `worker` 1)
   - `pnpm contract:test`: **6/6** Rust Soroban unit tests
   - `pnpm typecheck`: 0 errors across all 6 workspace packages
   - `pnpm --filter @sottolink/web build`: clean Next.js 15 production build
3. **Soroban CAP-84 routing contract (`contracts/sottolink`) written, tested & deployed to Stellar Testnet:**
   - Contract ID: `CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U`
   - Disclosed Testnet USDC SAC: `CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF`
   - Live CAP-84 `W...` payment verified on ledger 6445242 (`5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1`)
   - **Critical live Protocol 30 fix:** Updated `packages/stellar/src/events.ts` to decode CAP-67/CAP-84 SAC transfer events carrying `{ amount, to_muxed_id }` map payloads and reconstruct the `W...` destination address; verified against the live Testnet event and added a regression test.
4. **End-to-end verification script & documentation:** Added `scripts/deploy-testnet.ts`, `scripts/deploy-testnet.sh`, `scripts/demo-e2e.ts`, `README.md`, `docs/STELLAR_2026.md`, and `docs/COMPATIBILITY.md`.
