# Stellar testnet evidence

All of this ran on the Stellar **test** network (`Test SDF Network ; September 2015`), where the
money has no real value. Stellar reported Protocol 30. Tools used: the Stellar command-line tool
30.0.1, the JavaScript Stellar library 17.5.0, and the Rust contract library pinned at 30.1.0.

## What was put on the test network (28 December 2026)

| Item | Value |
| --- | --- |
| Shared payment program (`SottoLinkRouter`) | `CCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAHI` |
| Program build fingerprint (WASM hash) | `72d5f10804ad3cce1998b7418b6189068e1ac263c2fcc8f242cf2be35f31a54c` (9,402 bytes optimized) |
| Test dollar token (Stellar Asset Contract) | `CA2DXYH4TBRT7MEL5PE4R5WSH35EAAZEA5CSRLBBJBINBOBSNEPJ572C` — a `USDC` token we created for testing, **not** Circle USDC |
| Token issuer account | `GBCYZ2A2U2L4C7FGNORH73EGZ427MIA7WPKVB34NM6WO2BM2YTQ6Y7S5` |
| Shop owner account | `GBWU2QUYRLT6JWNKM7FPU7JWAYVHDAXMNVJQKQ2Y2MLZWCHXTQH6OCVP` |
| Payout account | `GA7I7I3FLFHUE24UGMVRZZUF3KFJFNFAVUNI6OEWUCVRUA3SWVX464EM` |
| Customer test account | `GDTMYXOS3G2ZRCFJJGHGNSUMOHXZGAPQBV4H4YG3BXANFKT7LE7QY34E` |
| `W...` address for invoice 1 | `WCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAAAAAAAAAAAAFW6W` |

## Full run on the test network (ledgers 6492406 to 6492411)

| Step | What happened | Ledger | Transaction |
| --- | --- | --- | --- |
| 1 | Set up the program: owner, payout account, token | 6492406 | `ea3cd46832d1363d64f5bb74f3d07dfbeb6703d2811f649e964a4623702a653e` |
| 2 | Customer paid 10 test dollars straight to the `W...` address for invoice 1 | 6492407 | `9a6377eba01e19a17666fc0c718a22268556c06eeecba3b1232a176610eebbb3` |
| 3 | Program was told about invoice 2 (25 test dollars due) | 6492408 | `9caf22fd1be3ee270695d405600810b498a0f26e703a8555fb39cd2735022b16` |
| 4 | Customer paid invoice 2 through the program | 6492409 | `d320b46d08917f910dd53ed6ad280b60ed74d77c2cab563f25b4ec5399145f69` |
| 5 | Owner refunded 5 test dollars on invoice 2 | 6492410 | `d316b6e2c1fddeef2a09963e44d97af0892fcb08215024de4350b5f91647977e` |
| 6 | Owner moved 20 test dollars to the payout account | 6492411 | `745a2b1b2659c4bcd53db28e87403b941ab2d27842f4db4fdd507afe23015a46` |
| 7 | Over-refund error-order check: requesting 21 test dollars on invoice 2 when remaining balance is 10 test dollars returned `HostError: Error(Contract, #7)` (`RefundExceedsReceived`) before `#6` (`InsufficientBalance`) | simulated after 6492411 | verified via Soroban RPC `simulateTransaction` |

## Live website end-to-end checkout on Testnet (28 December 2026)

- **Invoice:** `inv_GWTTDU6TPRHWNS82EG69H8XGRJ` (sequence `#2`, 100.00 GHS -> 8.50 test USDC)
- **Payment address (`W...`):** `WCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAAAAAAAAAAAAIHNW`
- **Flow verified live on `https://sottolink.vercel.app`:** signed in, created and published the invoice, prepared the transfer via `/api/pay/[token]/prepare`, signed and submitted on Stellar Testnet with a funded test keypair, polled `/api/pay/[token]/status` (which ran the indexer against Soroban RPC), confirmed status transitioned to `paid` in persistent PostgreSQL, and verified HTTP 200 on the public receipt page.
- **Confirmed transaction:** `3689db3d21c2bfc5bb283081755b978eb9644b0b26871866a0296dce198639fa` (ledger `6492430`)
- **Public receipt:** `https://sottolink.vercel.app/receipt/rcpt_UPZULQ43E9969226ZRFRF2MBXE`

## What a real payment record looks like (Protocol 30)

When a customer pays a `W...` address, Stellar stores the payment like this:

- The record lists `transfer`, the sender, and the **base** contract address (`C...`).
- The payment details are a small map: the amount, plus the invoice number as `to_muxed_id`.

So the app rebuilds the full `W...` address from the contract address and the invoice number. Our
payment reader in `packages/stellar/src/events.ts` understands both this new format and the older
simple amount format. It decoded the live payment record from ledger 6492407 cleanly (and a real
record from ledger 6445242 is kept as a unit test fixture).

## Payment time stamps

Stellar now records ledger times down to the millisecond. The app reads that time from Stellar's
record and never uses the customer's device clock. If only whole seconds are available it falls
back to seconds.

## Which Stellar 2026 changes SottoLink uses

| Change | What it does for SottoLink | Status |
| --- | --- | --- |
| CAP-84 (muxed contract addresses) | Gives every invoice its own `W...` address, so one shop can take payments for many invoices without asking customers to type a reference. | Live on testnet, including the real payment above. |
| CAP-67 (unified asset events) | The record format that carries the invoice number in a payment. | Reader tested against the live record. |
| CAP-88 (millisecond times) | More precise receipt times taken from Stellar records. | Reader tested locally; live use not shown yet. |
| CAP-71 (delegated permissions) | Refund limits for cashiers with an expiry. | Enforced in the app's database; Stellar-level credentials are not built. |
| CAP-74/75 (commitments), CAP-85/86 (upgrades, storage), CAP-78/79 | Invoice privacy, upgrades, storage rules and address conversion. | Not built yet. |
| ML-DSA signatures | Not used. Refunds are approved by the shop owner in the app. | Not built. |

## Checks you can repeat

```bash
pnpm contract:test                      # 6 Rust tests for SottoLinkRouter
pnpm test                               # 58 app and database tests
node apps/web/scripts/verify-cap84.mjs <transaction-hash>   # read a test-net payment back
```
