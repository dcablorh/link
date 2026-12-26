# Stellar compatibility

| Capability | Version and source | Observed result | Release gate |
| --- | --- | --- | --- |
| RPC network identity | Stellar Testnet RPC, `getNetwork` | Public RPC returned passphrase `Test SDF Network ; September 2015` and protocol 30. | Recheck before deploying. |
| CAP-84 muxed contract destinations | Stellar JS SDK 17.5.0. [Stellar muxed address guide](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos) | Local tests verified W-address encoding and synthetic transfer event decoding. The guide specifies that W destinations require a contract function accepting a muxed address, such as the SAC transfer destination. | Soroban preparation and finalized receipt verified for a native Testnet fixture. Browser extension signing and a merchant-owned receiver remain pending. |
| Contract resource limits | [Stellar resource limits](https://developers.stellar.org/docs/build/guides/fees/resource-limits) | The guide documents measurements for mainnet. The isolated Testnet spike measured the minimum simulated resource fee and finalized transaction fee. | Record simulation and finalized testnet evidence. |

The [CAP-84 specification](https://github.com/stellar/stellar-protocol/blob/master/core/cap-0084.md) and the finalized Testnet event agree. The recipient topic contains the base C address and `to_muxed_id` is in the data map. The browser uses [Varial SDK 7.0.0](https://github.com/stellar/freighter-developer-docs/blob/main/extension/installation.md) for `requestAccess`, Testnet identity checking and `signTransaction`. The extension itself remains to be exercised. See [Stellar protocol evidence](STELLAR_2026.md) for both finalized payment hashes.
