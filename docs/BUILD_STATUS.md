# SottoLink build ledger

Status values: planned / written / parses / tested / deployed.

| ID | Requirement | Status | Evidence / notes |
| --- | --- | --- | --- |
| SO-01 | Merchant onboarding | written | Seed creates merchant/store/members; owner-only settlement update API in place. Invite flow + wallet ownership proof still to do. |
| SO-02 | Invoice composer | tested | Integer totals, discount and tax tests and immutable publication. Web composer builds. |
| SO-03 | Payment links & QR | testnet tested | Finalized CAP-84 transfer to one invoice reference reconciled with an indexed receipt. Three distinct live invoices and merchant receiver deployment remain pending. |
| SO-04 | FX quote service | tested (domain + db) | Locked quote, expiry, consent-to-refresh tested; disclosed fixture rate (not live oracle). |
| SO-05 | Customer checkout | implemented / testnet API tested | Varial review and wallet signing, Testnet-only preparation, status polling and pending-hash recovery. Testnet smoke used a temporary payer key. Extension approval and mobile wallet signing remain unverified. |
| SO-06 | Payment verification | testnet tested | Real CAP-84 SAC transfer payload decoded and indexed. Existing database replay tests pass. Cursor recovery across an RPC retention gap remains pending. |
| SO-07 | Reconciliation engine | tested (domain + db) | Exact, partial, overpay, wrong asset, unknown ref, late, duplicate cases tested; exception queue + resolve tested. |
| SO-08 | Refunds & adjustments | tested (db) | Cumulative cap incl. pending, concurrent request test, cashier delegation limit/expiry/revocation, owner approval. Testnet payout helper written (gated). |
| SO-09 | Receipts & notifications | tested (db) | Receipt issued only for verified allocations; public receipt page written; outbox + signed webhook delivery written in worker. |
| SO-10 | Cashier POS | implemented | Dedicated role-gated POS route, product search, cart, shifts and Testnet checkout. The live smoke created its invoice through the POS API. |
| SO-11 | Catalog & recurring billing | partial | Product create/archive UI and tests. Recurring invoices, stock and variants remain pending. |
| SO-12 | Merchant analytics | partial | Daily report page and CSV export backed by verified ledger events and confirmed refunds. Reconciliation and store day-key tests pass. Conversion and store comparisons remain pending. |
| SO-13 | Developer integrations | partial | Owner UI creates scoped keys, shows them once and revokes them. Webhook endpoints are listed. SDK, endpoint controls and delivery logs remain pending. |
| SO-14 | Local settlement expansion | blocked | Requires verified partner; not started. |

See `docs/HANDOFF.md` for the exact next steps and remaining work.

## Latest verification

- Web typecheck and production build passed after fixing the POS syntax and workspace import resolution. Next emitted webpack cache warnings.
- All 53 existing domain, Stellar and database tests passed through the root test command. Browser checks run separately.
- Testnet RPC returned Protocol 30 and the expected testnet passphrase. See [compatibility](COMPATIBILITY.md) and [Stellar evidence](STELLAR_2026.md).
- Checkout uses a Soroban transfer via wallet signing; classic payment URIs remain unsuitable for CAP-84.
- Local PGlite migration and demo seed passed. The production login API and authenticated dashboard returned HTTP 200. The loopback HTTP smoke request passed the issued session cookie explicitly because production cookies require a secure client connection.

## CAP-84 checkout evidence

- Stellar Testnet finalized a one-stroop XLM payment through the local checkout prepare API at ledger `6454976`. The indexer marked invoice reference `1` paid and issued a receipt with hash `eedb727dedc0971b04190df1f5e9ca3e1b9705649d20b1e9e33183a6fb58e91f` and fee `6496` stroops.
- The provisional recipient was the existing native SAC on Testnet. The payment used a fresh Friendbot-funded payer and a dedicated fixture database. This does not establish a merchant-owned receiver, USDC issuer support in the demo, or an end-to-end Varial extension signing session.
- The live RPC showed that a single-segment topic matcher discarded transfers with address topics. The indexer now matches the transfer symbol and destination contract with a trailing wildcard and decodes the CAP-84 muxed ID from the event map.

## Interface verification

- The Bevel-inspired landing, login, merchant navigation and checkout use shared design tokens and separate task surfaces. DoItWell guided the work. The reference review and decisions are in [DESIGN.md](../DESIGN.md).
- Eight Edge Playwright tests passed against the production build and standalone HTML, including landing-to-report navigation at 360, 768 and 1440 pixels, catalog and scoped API key mutations, cashier restrictions, and checkout wallet feedback at phone and desktop sizes.
- The standalone HTML walkthrough opens all 16 screen states with networking disabled. Browser checks cover invoice creation, review, an illustrative payment, receipt and refund. The walkthrough has no wallet connection.
