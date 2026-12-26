# Stellar testnet evidence

All of this ran on the Stellar **test** network (`Test SDF Network ; September 2015`), where the
money has no real value. Stellar reported Protocol 30. Tools used: the Stellar command-line tool
30.0.1, the JavaScript Stellar library 17.5.0, and the Rust contract library now pinned at 30.1.0
(the deployed copy was built earlier with 22.0.11).

## What was put on the test network

| Item | Value |
| --- | --- |
| Shared payment program (`SottoLinkRouter`) | `CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U` |
| Program build fingerprint (WASM hash) | `11b49e69aaea028c7b178ffa5f636072c8642c4e6fbca342930d57dd66f54ae4` (9,427 bytes after shrinking) |
| Test dollar token (Stellar Asset Contract) | `CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF` — a `USDC` token we created for testing, **not** Circle USDC |
| Token issuer account | `GBB5JONPBT6JZROIU4Q2GP7VIBSK34YHHZC4NQ3JP4L2SQSWXEZ3YSCR` |
| Shop owner account | `GCJZ7UDY52KNOEFL4MBB7F7ILAFKR5G6GGOS5JWGYEHAXFQ4JWWMXPLK` |
| Payout account | `GC7Y33QYCSD7SHE6JHY22U2AAQLOIXYIHXJ5DRQH477LKJNEQMBEEKU2` |
| Customer test account | `GBQCLTXSVND3RECCDQQ7ZYSP7B4WCQLOM76RBMI67G2SY2P3RPZL3ATW` |
| `W...` address for invoice 1 | `WDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYRECAAAAAAAAAAAAFCJ6` |

## Full run on the test network (ledgers 6445241 to 6445246)

| Step | What happened | Ledger | Transaction |
| --- | --- | --- | --- |
| 1 | Set up the program: owner, payout account, token | 6445241 | `94c81da542938bc1d67867937645ad28550d50d0948d3ca5f53646cc547aa87a` |
| 2 | Customer paid 10 test dollars straight to the `W...` address for invoice 1 | 6445242 | `5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1` |
| 3 | Program was told about invoice 2 (25 test dollars due) | 6445243 | `3ac0757d7e38b55b5244210cd6af05311bf82097a9ef414a248724b9afb19f8b` |
| 4 | Customer paid invoice 2 through the program | 6445244 | `a0e1374b1eb3adb68a00eec7b32ae6015dd6626cf96f743865a3f92e4d6b0f15` |
| 5 | Owner refunded 5 test dollars on invoice 2 | 6445245 | `e248a2d6070cdccb214a9506e8d20c8d1abae8d601321b6405464470497b1f93` |
| 6 | Owner moved 20 test dollars to the payout account | 6445246 | `d6f8d0e94bd89f8dca46bb32845a4186bf5614bd921f002a28bb6599989379ee` |

## What a real payment record looks like (Protocol 30)

When a customer pays a `W...` address, Stellar stores the payment like this:

- The record lists `transfer`, the sender, and the **base** contract address (`C...`).
- The payment details are a small map: the amount, plus the invoice number as `to_muxed_id`.

So the app rebuilds the full `W...` address from the contract address and the invoice number. Our
payment reader in `packages/stellar/src/events.ts` understands both this new format and the older
simple amount format. A real payment record from ledger 6445242 is kept as a test.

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

The deployed program at the address above was built before a small error-order fix: asking for a
refund larger than what was received now says "refund too large" before checking the balance.
Tests cover the fix; the contract needs a fresh deploy to pick it up.
