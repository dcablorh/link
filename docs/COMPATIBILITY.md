# SottoLink — Compatibility & Boundaries

## SDK & Protocol Matrix

| Layer | Version / Standard | Notes |
| --- | --- | --- |
| Stellar CLI | `30.0.1` | Builds `wasm32v1-none` Soroban contracts and deploys SACs |
| `@stellar/stellar-sdk` | `17.5.0` | Supports CAP-84 `muxedContract` (`W...`) StrKey addresses |
| `soroban-sdk` | `22.0.11` | Compiles `contracts/sottolink` to 9,427-byte optimized WASM |
| Node.js / pnpm | `Node >= 20.9`, `pnpm 9.15.9` | Next.js 15.5 App Router + Vitest 2.1 + PGlite / PostgreSQL |

## Wallet & Checkout Compatibility

- **CAP-84 `W...` transfers:** Verified live on Stellar Testnet via Soroban SAC `transfer(from, W..., amount)`.
- **Checkout deep link:** `/pay/[token]` renders a server-generated QR code and a SEP-7-style `web+stellar:pay` link plus copyable `W...` destination and exact amount.
- **Passkey / gasless smart wallet checkout:** Not implemented in this release (customers pay from a Stellar wallet or via the Testnet CLI/SDK script).

## Disclosed Fixtures & Trust Boundaries

1. **Disclosed Testnet Asset:** The Testnet `USDC` SAC (`CAUNOLUTV5MMSGUKBL6S35NGKMCR6OZSVALAMFC4O7JWNFH2MT77NLTF`) is a disclosed test asset issued by `GBB5JONPBT6JZROIU4Q2GP7VIBSK34YHHZC4NQ3JP4L2SQSWXEZ3YSCR`, not Circle USDC.
2. **Disclosed FX Quote Fixture:** GHS-to-USDC quotes use the disclosed server-side rate `FX_RATE_SCALED` (default `0.085` USDC/GHS) with explicit quote lock, expiry, and customer refresh consent. It is **not** a live oracle and is labelled as a disclosed fixture in the UI and reports.
3. **Refund Payouts:** In-app Testnet payout execution is gated behind `ENABLE_TESTNET_PAYOUTS=true` and `REFUND_PAYOUT_SECRET` and targets classic `G...` accounts; on-chain `SottoLinkRouter::refund` is verified directly on Testnet for owner-signed contract refunds.
4. **Database Mode:** Production deployments should supply `DATABASE_URL` (PostgreSQL) and run `pnpm worker` for durable indexing and webhook delivery. Local/demo mode defaults to embedded PGlite (`./.pglite` locally, `/tmp/.pglite` on Vercel serverless) with throttled web auto-indexing on checkout polls.
