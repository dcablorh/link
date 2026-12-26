# SottoLink build ledger

Status values: planned / written / parses / tested / deployed.

| ID | Requirement | Status | Evidence / notes |
| --- | --- | --- | --- |
| SO-01 | Merchant onboarding | written | Seed creates merchant/store/members; owner-only settlement update API in place. Invite flow + wallet ownership proof still to do. |
| SO-02 | Invoice composer | tested (domain + db) | Integer totals/tax/discount tests, unique sequence id, draft→open immutability. UI composer written, not yet built. |
| SO-03 | Payment links & QR | tested (domain + stellar) / written UI | CAP-84 W address round-trip tests; QR rendered server-side; `/pay/[token]` page written. Live testnet payment to W not yet run. |
| SO-04 | FX quote service | tested (domain + db) | Locked quote, expiry, consent-to-refresh tested; disclosed fixture rate (not live oracle). |
| SO-05 | Customer checkout | written | Mobile-first `/pay/[token]` with polling, quote refresh, clear status; passkey/sponsored wallet not started. |
| SO-06 | Payment verification | tested (db) | SAC transfer decode tests; ledger event unique constraint; duplicate replay tested; durable cursor implemented. |
| SO-07 | Reconciliation engine | tested (domain + db) | Exact, partial, overpay, wrong asset, unknown ref, late, duplicate cases tested; exception queue + resolve tested. |
| SO-08 | Refunds & adjustments | tested (db) | Cumulative cap incl. pending, concurrent request test, cashier delegation limit/expiry/revocation, owner approval. Testnet payout helper written (gated). |
| SO-09 | Receipts & notifications | tested (db) | Receipt issued only for verified allocations; public receipt page written; outbox + signed webhook delivery written in worker. |
| SO-10 | Cashier POS | written | `PosClient` + `/api/pos/checkout` + shifts tested; page wrapper still to add. |
| SO-11 | Catalog & recurring billing | partial | Products + archive tested; recurring billing not started. |
| SO-12 | Merchant analytics | tested (db) | Daily report reconciles to ledger + confirmed refunds; timezone-aware day keys; CSV export route. Reports page to add. |
| SO-13 | Developer integrations | tested (db) | Scoped API keys create/auth/revoke tested; HMAC webhook signature + replay window tested; docs page to add. |
| SO-14 | Local settlement expansion | blocked | Requires verified partner; not started. |

See `docs/HANDOFF.md` for the exact next steps and remaining work.

## Latest verification

- Web typecheck and production build passed after fixing the POS syntax and workspace import resolution. Next emitted webpack cache warnings.
- All 53 existing domain, Stellar and database tests passed. The recursive test command still exits nonzero because web and worker have no Vitest suites.
- Testnet RPC returned Protocol 30 and the expected testnet passphrase. See [compatibility](COMPATIBILITY.md) and [Stellar evidence](STELLAR_2026.md).
- SO-03 and SO-05 depend on a Soroban wallet-signing flow and a finalized CAP-84 transfer. Classic payment URIs cannot send to a W address.
- Local PGlite migration and demo seed passed. The production login API and authenticated dashboard returned HTTP 200. The loopback HTTP smoke request passed the issued session cookie explicitly because production cookies require a secure client connection.
