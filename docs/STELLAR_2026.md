# Stellar protocol evidence

| CAP | Owner and user benefit | SDK API and evidence | Status and limits |
| --- | --- | --- | --- |
| CAP-74 / CAP-75 | SottoLink invoice commitments | Pending Rust SDK spike and cross-language vectors. | Planned. |
| CAP-78 / CAP-79 | SottoLink storage lifetime and muxed address handling | Rust expiry, restoration and address conversion tests pending. | Planned. |
| CAP-71 | SottoLink scoped cashier approval | Database delegation tests cover limits, expiry and revocation. Stellar credentials are pending. | Application authorization tested. |
| CAP-85 / CAP-86 | SottoLink merchant account upgrades and migrations | Authorized upgrade and storage migration tests pending. | Planned. |
| CAP-84 | SottoLink routes payments to invoices sharing a destination | JS SDK 17.5.0 `Address.muxedContract`. Local tests cover W encoding and synthetic SAC transfer event decoding. `getNetwork` confirmed Testnet Protocol 30. | Local SDK tests passed. No deployed contract ID, finalized transfer hash or measured resource cost. |
| CAP-88 | SottoLink timestamps receipts from ledger evidence | Local synthetic timestamp tests passed. Live RPC and contract clock exposure remain unverified. | Local decoding tested. No transaction evidence. |
