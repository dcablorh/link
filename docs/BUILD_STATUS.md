# SottoLink build ledger

Status values: planned / written / parses / tested / deployed.

| ID | Requirement | Status | Evidence / notes |
| --- | --- | --- | --- |
| SO-01 | Merchant onboarding | tested | Seed creates merchant/store/members; owner-only settlement & CAP-84 contract update UI (`/settings`) + API verified. |
| SO-02 | Invoice composer | tested | Integer totals/tax/discount tests, unique sequence id, draft->open immutability, composer UI built and verified. |
| SO-03 | Payment links & QR | deployed | CAP-84 `W...` round-trip tests + live Testnet SAC payment to `W...` verified on ledger 6445242 (`5705ae6c...`); QR rendered server-side; `/pay/[token]` built. |
| SO-04 | FX quote service | tested | Locked quote, expiry, consent-to-refresh tested; disclosed fixture rate (not live oracle). |
| SO-05 | Customer checkout | tested | Mobile-first `/pay/[token]` with polling, quote refresh, clear status; passkey/sponsored wallet deferred and disclosed. |
| SO-06 | Payment verification | deployed | Live Protocol 30 CAP-67/CAP-84 `to_muxed_id` SAC event decoding verified against ledger 6445242; unique ledger event constraint + duplicate replay tested. |
| SO-07 | Reconciliation engine | tested | Exact, partial, overpay, wrong asset, unknown ref, late, duplicate cases tested in Vitest + `scripts/demo-e2e.ts`; exception queue + resolve built. |
| SO-08 | Refunds & adjustments | deployed | Cumulative cap incl. pending, concurrent request test, cashier delegation limit/expiry/revocation, owner approval, and live Testnet `SottoLinkRouter::refund` verified (ledger 6445245). |
| SO-09 | Receipts & notifications | tested | Receipt issued only for verified allocations; public `/receipt/[token]` built; outbox + HMAC-SHA256 webhook signing tested. |
| SO-10 | Cashier POS | tested | `/pos` page, `PosClient`, `/api/pos/checkout`, and shift tracking built and tested. |
| SO-11 | Catalog & recurring billing | partial | `/catalog` UI + add/archive API tested; recurring billing deferred and disclosed. |
| SO-12 | Merchant analytics | tested | `/reports` page + daily report reconciled to ledger + confirmed refunds + CSV download route verified. |
| SO-13 | Developer integrations | tested | `/developers` UI + scoped API keys create/auth/revoke + HMAC webhook signature & replay window tested. |
| SO-14 | Local settlement expansion | deferred | Requires licensed local off-ramp partner; honestly disclosed as out of scope. |
| SO-15 | Soroban CAP-84 router contract | deployed | `contracts/sottolink` (`SottoLinkRouter`, 6/6 Rust tests, 9.4 KB WASM) deployed on Stellar Testnet at `CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U`. |
