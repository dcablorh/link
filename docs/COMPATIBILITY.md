# Stellar compatibility

| Capability | Version and source | Observed result | Release gate |
| --- | --- | --- | --- |
| RPC network identity | Stellar Testnet RPC, `getNetwork` | Public RPC returned passphrase `Test SDF Network ; September 2015` and protocol 30. | Recheck before deploying. |
| CAP-84 muxed contract destinations | Stellar JS SDK 17.5.0. [Stellar muxed address guide](https://developers.stellar.org/docs/build/guides/transactions/pooled-accounts-muxed-accounts-memos) | Local tests verified W-address encoding and synthetic transfer event decoding. The guide specifies that W destinations require a contract function accepting a muxed address, such as the SAC transfer destination. | Replace the classic payment URI with a Soroban wallet-signing flow. Verify simulation resources and a finalized transfer before enabling payment. |
| Contract resource limits | [Stellar resource limits](https://developers.stellar.org/docs/build/guides/fees/resource-limits) | The guide documents measurements for mainnet. SottoLink testnet transaction costs remain unmeasured. | Record simulation and finalized testnet evidence. |
