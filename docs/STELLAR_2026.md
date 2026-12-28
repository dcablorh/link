# Stellar testnet evidence

All of this ran on the Stellar **test** network (`Test SDF Network ; September 2015`), where the
money has no real value. Stellar reported Protocol 30. Tools used: the Stellar command-line tool
30.0.1, the JavaScript Stellar library 17.5.0, and the Rust contract library pinned at 30.1.0.

## What was put on the test network (28 December 2026)

| Item | Value |
| --- | --- |
| Shared payment program (`SottoLinkRouter`) | `CDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSECVU` |
| Program build fingerprint (WASM hash) | `72d5f10804ad3cce1998b7418b6189068e1ac263c2fcc8f242cf2be35f31a54c` (9,402 bytes optimized) |
| Test dollar token (Stellar Asset Contract) | `CAENQVCMJEJG7ZJKLWGBFXJVFG6R6763MKXYCEG5NGCPZYWYADD5VTQZ` — a `USDC` token we created for testing, **not** Circle USDC |
| Token issuer account | `GCZ2KB2PPQRYDHKNQS3VIG6BIDYSDRYM7OMB5GZZP4ZWMSP3GHWTKZYH` |
| Shop owner account | `GBR74Y2D3IYBPSSXGXQ2QOESQD3HKN4J5VCBRZR7EDRL5WR5KVNKA3VG` |
| Payout account | `GAVBV4HKOOHPDS2VEWLWCS56BSC756CFKX4Z3FL2NRNA3KLQY6USUTEN` |
| Customer test account | `GBCJHGYJ3J43MJRWPZBADJYEJZLA4MWTUPWM4JJ7VZOBX3OOZ7VCEY5H` |
| `W...` address for invoice 1 | `WDIIJ7SY6L3LQAD2SO35BVJWWY67PE64YACAGYG244MECKLAOUBSEAAAAAAAAAAAAHYME` |

## Full run on the test network (ledgers 6492241 to 6492246)

| Step | What happened | Ledger | Transaction |
| --- | --- | --- | --- |
| 1 | Set up the program: owner, payout account, token | 6492241 | `cf828bbfd76910b1d07b4693fabcbbe04a95c89c77d1cdc192d55453f235b129` |
| 2 | Customer paid 10 test dollars straight to the `W...` address for invoice 1 | 6492242 | `6e6b2ad6dfed4b2ac9fb7c694a33c293f65f7bf96bff491fc1b358fff8ee7aa6` |
| 3 | Program was told about invoice 2 (25 test dollars due) | 6492243 | `1847f2e3e654c41eea9799d07852beea717202d41f06f301a0c825a7c57d1dce` |
| 4 | Customer paid invoice 2 through the program | 6492244 | `e9768d850d6b9d19e977687bc487e28cb05f2b0dee4bc02eac096f60f86ac312` |
| 5 | Owner refunded 5 test dollars on invoice 2 | 6492245 | `53f1be5a754ee987418455013d897d8723e01054f6ce09b7154bf23def9c0620` |
| 6 | Owner moved 20 test dollars to the payout account | 6492246 | `59b34b52de8a15317b803e9a6362c9c7d17fde3fcffc686cece60b0ad23e47ad` |
| 7 | Over-refund error-order check: requesting 21 test dollars on invoice 2 when remaining balance is 10 test dollars returned `HostError: Error(Contract, #7)` (`RefundExceedsReceived`) before `#6` (`InsufficientBalance`) | simulated after 6492246 | verified via Soroban RPC `simulateTransaction` |

## What a real payment record looks like (Protocol 30)

When a customer pays a `W...` address, Stellar stores the payment like this:

- The record lists `transfer`, the sender, and the **base** contract address (`C...`).
- The payment details are a small map: the amount, plus the invoice number as `to_muxed_id`.

So the app rebuilds the full `W...` address from the contract address and the invoice number. Our
payment reader in `packages/stellar/src/events.ts` understands both this new format and the older
simple amount format. It decoded the live payment record from ledger 6492242 cleanly (and a real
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
