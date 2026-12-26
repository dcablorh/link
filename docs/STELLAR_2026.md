# SottoLink — Stellar Protocol 30 (2026) Verification

Verified live on Stellar Testnet (`Test SDF Network ; September 2015`) using `stellar-cli 30.0.1`, `@stellar/stellar-sdk@17.5.0`, and `soroban-sdk 22.0.11` (`wasm32v1-none`).

## Deployed Contracts & Accounts (Testnet)

| Artifact | Value |
| --- | --- |
| Routing Contract (`SottoLinkRouter`) | `CDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYREDV7U` |
| Contract WASM Hash | `11b49e69aaea028c7b178ffa5f636072c8642c4e6fbca342930d57dd66f54ae4` (9,427 bytes optimized) |
| Disclosed Test Asset (SAC) | `CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF` (`USDC` — test issuer, **not** Circle USDC) |
| Disclosed Test Asset Issuer | `GBB5JONPBT6JZROIU4Q2GP7VIBSK34YHHZC4NQ3JP4L2SQSWXEZ3YSCR` |
| Owner Account | `GCJZ7UDY52KNOEFL4MBB7F7ILAFKR5G6GGOS5JWGYEHAXFQ4JWWMXPLK` |
| Settlement Account | `GC7Y33QYCSD7SHE6JHY22U2AAQLOIXYIHXJ5DRQH477LKJNEQMBEEKU2` |
| Customer Test Account | `GBQCLTXSVND3RECCDQQ7ZYSP7B4WCQLOM76RBMI67G2SY2P3RPZL3ATW` |
| CAP-84 `W...` Address (Invoice #1) | `WDR7MEAVWFGIYK7RN2MTEA3624QUXLYJ6P7VYOEB7EPOL5JRQYRECAAAAAAAAAAAAFCJ6` |

## Live Testnet Transaction Proof (Ledgers 6445241–6445246)

| Step | Operation | Ledger | Transaction Hash |
| --- | --- | --- | --- |
| 1 | `SottoLinkRouter::init(owner, settlement, sac)` | 6445241 | `94c81da542938bc1d67867937645ad28550d50d0948d3ca5f53646cc547aa87a` |
| 2 | **CAP-84 `W...` Direct SAC Transfer** (`10 USDC` -> Invoice #1) | 6445242 | `5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1` |
| 3 | `SottoLinkRouter::register_invoice(2, 25 USDC)` | 6445243 | `3ac0757d7e38b55b5244210cd6af05311bf82097a9ef414a248724b9afb19f8b` |
| 4 | `SottoLinkRouter::pay_invoice(customer, 2, 25 USDC)` | 6445244 | `a0e1374b1eb3adb68a00eec7b32ae6015dd6626cf96f743865a3f92e4d6b0f15` |
| 5 | `SottoLinkRouter::refund(customer, 2, 5 USDC)` | 6445245 | `e248a2d6070cdccb214a9506e8d20c8d1abae8d601321b6405464470497b1f93` |
| 6 | `SottoLinkRouter::sweep(20 USDC -> settlement)` | 6445246 | `d6f8d0e94bd89f8dca46bb32845a4186bf5614bd921f002a28bb6599989379ee` |

## CAP-67 + CAP-84 Event Shape Discovery (Live Protocol 30)

During live Testnet verification of tx `5705ae6c57e053513cb18cd73a5483bb44e2294e46ae3da9d8e0e87d5fa276f1`, we confirmed that a Soroban SAC `transfer(from, W(contract_id, invoice_seq), amount)` emits a CAP-67 unified asset event:

- `topics`: `["transfer", from: Address, to: C... (base contract), asset: "USDC:<issuer>"]`
- `value`: `Map { amount: i128, to_muxed_id: u64 }` (e.g. `{ amount: 100000000n, to_muxed_id: 1n }`)

`packages/stellar/src/events.ts` (`decodeSacTransfer` / `parseRpcEvent`) handles **both** this live Protocol 30 CAP-67/CAP-84 map payload (reconstructing `W(contract_id, to_muxed_id)` via `encodeMuxedContractAddress`) and the classic `i128` transfer payload.

## CAP-88 Millisecond Ledger Timestamps

`parseLedgerCloseTimeMs` in `packages/stellar/src/events.ts` parses ISO-8601 `ledgerClosedAt` timestamps from Soroban RPC with millisecond precision and falls back to integer seconds, never trusting client clocks for settlement or quote expiry.
