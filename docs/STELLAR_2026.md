# Stellar protocol evidence

| CAP | Owner and user benefit | SDK API and evidence | Status and limits |
| --- | --- | --- | --- |
| CAP-74 / CAP-75 | SottoLink invoice commitments | Pending Rust SDK spike and cross-language vectors. | Planned. |
| CAP-78 / CAP-79 | SottoLink storage lifetime and muxed address handling | Rust expiry, restoration and address conversion tests pending. | Planned. |
| CAP-71 | SottoLink scoped cashier approval | Database delegation tests cover limits, expiry and revocation. Stellar credentials are pending. | Application authorization tested. |
| CAP-85 / CAP-86 | SottoLink merchant account upgrades and migrations | Authorized upgrade and storage migration tests pending. | Planned. |
| CAP-84 | SottoLink routes payments to invoices sharing a destination | JS SDK 17.5.0 `Address.muxedContract`. Local tests cover W encoding and synthetic SAC transfer event decoding. `getNetwork` confirmed Testnet Protocol 30. | Local SDK tests and finalized Testnet SAC checkout passed. No deployed SottoLink receiver. See the evidence below. |
| CAP-88 | SottoLink timestamps receipts from ledger evidence | Local synthetic timestamp tests passed. Live RPC and contract clock exposure remain unverified. | Local decoding tested. No transaction evidence. |

## Finalized CAP-84 evidence

Testnet RPC reported Protocol 30. The isolated spike used JS SDK 17.5.0 and the native XLM SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` as both the asset contract and the disposable receiver. This verifies the SAC transfer and indexer, with no SottoLink receiver contract deployed.

| Verification | Transaction hash | Ledger | Reference | Fee |
| --- | --- | --- | --- | --- |
| Isolated SAC transfer | `1f71cab1b90233ccc4737d0c29ed6e9818fee6677399f550a2d7085f7a2c1312` | 6454826 | 4242 | 11292 stroops minimum simulated resource fee, 6496 stroops charged |
| SottoLink preparation, ledger indexing and receipt | `eedb727dedc0971b04190df1f5e9ca3e1b9705649d20b1e9e33183a6fb58e91f` | 6454976 | 1 | 6496 stroops charged |

The isolated event ID was `0027723266571493376-0000000000`. RPC reported its close time in whole seconds. The event topics carry the base contract. The data map carries the exact `i128` amount and `u64 to_muxed_id`. Both transactions transferred one stroop. The checkout smoke asserted the unsigned invocation, signed as a temporary Friendbot-funded payer, checked final RPC success, waited for the invoice to become paid and checked the public receipt hash. Varial extension approval remains unverified.

Run the isolated verification while the transaction is within RPC retention:

```powershell
node apps/web/scripts/verify-cap84.mjs 1f71cab1b90233ccc4737d0c29ed6e9818fee6677399f550a2d7085f7a2c1312
```

For a fresh checkout smoke, seed a disposable PGlite directory with `SETTLEMENT_ASSET_KIND=native`, `NEXT_PUBLIC_SOTTOLINK_CONTRACT_ID` set to the native Testnet SAC above, `FX_RATE_SCALED=10` and `INDEXER_START_LEDGER` set to the latest Testnet ledger before the run. Start the web app with the same environment on `127.0.0.1:3011` and run `node apps/web/scripts/verify-checkout-testnet.mjs`. This submits one new one-stroop transfer from a fresh faucet-funded wallet.
