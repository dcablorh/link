# Versions, tools and known limits

## Versions we use

| Part | Version | Notes |
| --- | --- | --- |
| Stellar command-line tool | 30.0.1 | Builds and deploys the payment program on testnet |
| `@stellar/stellar-sdk` | 17.5.0 | Understands `W...` payment addresses |
| Rust contract library (`soroban-sdk`) | 30.1.0 | Builds `contracts/sottolink`; the version actually deployed on testnet was built with 22.0.11 before this bump |
| Rust toolchain | stable | Pinned in `contracts/sottolink/rust-toolchain.toml` |
| Node.js | 20.9 or newer | Tested on Node 26.15 |
| pnpm | 9.x | Workspaces for all packages |
| Next.js | 15.5 | Web app |
| Vitest | 2.1 | Tests |
| Database | PostgreSQL, or built-in PGlite | PGlite is used when `DATABASE_URL` is empty |

## Paying and wallets

- **`W...` payments:** each invoice gets a `W...` address that points at the shop's shared payment
  program. Paying it is a normal token transfer on Stellar. Checked live on testnet.
- **Payment page:** shows the invoice, the exact amount, a QR code, a copy button and a wallet button
  that asks the browser wallet to sign a prepared transaction.
- **Wallet extension signing:** the transaction is built and checked by the app; signing was proven
  on testnet with a temporary test key, not yet through a browser wallet extension.
- **Passkeys or fee sponsorship:** not built. The customer's own wallet pays the network fee.
- **Classic payment links:** not used, because a classic Stellar payment cannot carry the invoice
  address in the way the app needs.

## Things that are samples, not real

1. **Test dollar token.** The `USDC` token on testnet is one we issued ourselves, not Circle USDC.
2. **Exchange rate.** GHS to USDC uses a fixed sample rate (`FX_RATE_SCALED`, default 0.085 USDC per
   GHS). Quotes lock, expire and only refresh with the customer's agreement. It is clearly labelled
   as a sample.
3. **Website refund payouts** are switched off unless `ENABLE_TESTNET_PAYOUTS=true` and
   `REFUND_PAYOUT_SECRET` are set, and they only work to normal `G...` accounts. For real use the
   shop would sign the refund from its own wallet.
4. **Database on the live demo.** When no PostgreSQL address is set, the app uses a small built-in
   database. On Vercel that lives in a temporary folder (`/tmp/.pglite`) and is not permanent.
   A real deployment should set `DATABASE_URL` and run `pnpm worker`.
5. **Background jobs.** Notices to other apps and payment reading need the worker running
   (`pnpm worker`). On the local built-in database, the payment page also checks Stellar itself
   when polled.

## Trust: what is where

- The browser never holds private keys. Signing happens in the customer's wallet.
- The server never holds the shop's private key. Refund payouts, if switched on, use a separate
  test key set in the server environment.
- Every change needs a signed-in user with the right role, and the shop's own data only.
- The payment program on Stellar checks its own rules: only the owner can refund or move money out,
  and a refund can never exceed what the invoice received.
