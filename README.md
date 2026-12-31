# SottoLink

**SottoLink helps a shop send invoices and take payments, and it matches each payment to the right invoice on its own.**

A shop can price its goods in local money, such as Ghanaian cedis (GHS). Each invoice gets its own payment address, so the customer does not have to type a memo or reference number. When money arrives, the app checks it against the invoice and marks it as paid in full, partly paid, overpaid, late, paid in the wrong currency, or paid twice. Anything that does not match goes to a list for a person to review.

The payment addresses are special Stellar addresses that start with `W...`. They all point to one shared program on Stellar (called `SottoLinkRouter`), and the number inside each address tells the app which invoice the payment is for.

## Live app

- **Web app:** [https://sottolink.vercel.app](https://sottolink.vercel.app) (its saved data stays there between visits)

## Circle Testnet USDC

The live app at [sottolink.vercel.app](https://sottolink.vercel.app) now has a separate Circle shop. On December 29, 2026, we set it up with our own new payment program on the Stellar test network. To open it, go to the sign-in page and choose **Sign in to your Circle Testnet workspace**, then use the separate Circle shop login. There is no public sign-up.

The first shop, with the three sample accounts listed below, is still there and works as before. It still takes payments in the test dollar token that we made ourselves, not official Circle USDC. Its invoices, receipts and logins were not changed.

Our Circle payment program: [`CANPEX4EO2FAISSVQINTPVAVJBMETLA74LUAN25QLLB7IIZZSMES3WUN`](https://lab.stellar.org/r/testnet/contract/CANPEX4EO2FAISSVQINTPVAVJBMETLA74LUAN25QLLB7IIZZSMES3WUN). It uses the same checked program code as the first shop, and it is set up for official Circle test USDC.

One real test payment on the live site: we signed in to the Circle shop on `https://sottolink.vercel.app` and made a 1.00 GHS checkout. We then paid 0.085 Circle test USDC from a new test account. Before signing, we checked that the payment went to our Circle payment program with invoice number 15 and the exact amount. The payment was confirmed on the test network: [transaction `b3c59cb3b6de898372e085f5975ad8a1978471eebaca4612d6742d7fa3770e1d`](https://stellar.expert/explorer/testnet/tx/b3c59cb3b6de898372e085f5975ad8a1978471eebaca4612d6742d7fa3770e1d) (ledger 6510894). The live app marked the invoice as paid and made this receipt: [`rcpt_VE7F389RSG8PGRNAL9CWENU2SN`](https://sottolink.vercel.app/receipt/rcpt_VE7F389RSG8PGRNAL9CWENU2SN). The Circle shop's review list (Exceptions) stayed empty. The payment was signed by a test account using a script, not by a browser wallet extension.

The test USDC came from swapping a small amount of free test XLM for Circle test USDC on the test network ([swap transaction](https://stellar.expert/explorer/testnet/tx/7e220092dad7adf0343d4130737592d379904de31db5031607b1acadd78c25a6)). The 0.085 USDC is held by the payment program. It has not been moved to the shop's own account.

New independently provisioned Circle Testnet workspaces use [official Circle USDC on Stellar Testnet](https://developers.stellar.org/docs/build/agentic-payments/x402/quickstart-guide) (issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`, token contract `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`). Each workspace has its own verified payment router and settlement route.

### Verified payment scenarios

On December 29, 2026, an isolated SottoLink application connected to the real Stellar Testnet was tested end to end with official Circle USDC:

| Scenario | Confirmed result |
|---|---|
| Exact payment | 1 GHS invoice received 0.085 USDC; paid, with one receipt. [Transaction](https://stellar.expert/explorer/testnet/tx/305e70d288d4af3fbbed47ce0f29fe0511573f5260d9313218237c51f36f264c) |
| Partial payment | 2 GHS invoice received 0.085 of 0.17 USDC; correctly marked partially paid. [Transaction](https://stellar.expert/explorer/testnet/tx/8e89a60f322b5a297f88091fb9f1e7a2b6ad1b23e2bfe1d479b3cb1df3ee98a5) |
| Remaining balance | A second 0.085 USDC completed the same invoice; paid, with two receipts. [Transaction](https://stellar.expert/explorer/testnet/tx/fe9c433dab6b77d7c102d66a3780b5768d28ede3d204c834d7b479d481943e75) |
| Repeat reconciliation and cancellation | Re-reading ledger events did not duplicate receipts. A cancelled invoice rejected payment preparation and had no receipts. |

These are real Testnet payments, not simulated payments. We checked the saved records and receipts in a separate copy of the app on our own computer. The sign-in page shows the Circle workspace option only if that workspace and its owner account exist in the connected database. Anyone who sets up a separate copy with the setup command will see that option. See [Circle workspace setup and verification](docs/CIRCLE_TESTNET.md) for the exact steps and additional transaction evidence. The historical shared shop and its receipts below used a separate project test token; they are retained exactly and are not reclassified as Circle USDC.

## Historical Stellar Testnet evidence

The test network is a practice copy of Stellar. No real money is used.

- **Shared payment program (`SottoLinkRouter`):** [`CCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAHI`](https://lab.stellar.org/r/testnet/contract/CCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAHI) (build fingerprint `72d5f10804ad3cce1998b7418b6189068e1ac263c2fcc8f242cf2be35f31a54c`, matching the current code including the refund error-order check)
- **Test dollar token used for payments:** [`CA2DXYH4TBRT7MEL5PE4R5WSH35EAAZEA5CSRLBBJBINBOBSNEPJ572C`](https://lab.stellar.org/r/testnet/contract/CA2DXYH4TBRT7MEL5PE4R5WSH35EAAZEA5CSRLBBJBINBOBSNEPJ572C) (issuer: `GBCYZ2A2U2L4C7FGNORH73EGZ427MIA7WPKVB34NM6WO2BM2YTQ6Y7S5`. This is a test token we made, not Circle USDC.)
- **Real payment to the `W...` address of Invoice #1:** [`9a6377eba01e19a17666fc0c718a22268556c06eeecba3b1232a176610eebbb3`](https://stellar.expert/explorer/testnet/tx/9a6377eba01e19a17666fc0c718a22268556c06eeecba3b1232a176610eebbb3) (ledger `6492407`, sent to `WCSCM4WM5GEJEBPZDTPAN6JAGRA4G2ZYI5GJUITFPEM422GTHJBNWAAAAAAAAAAAAFW6W`)
- **Live website payment and receipt:** [`3689db3d21c2bfc5bb283081755b978eb9644b0b26871866a0296dce198639fa`](https://stellar.expert/explorer/testnet/tx/3689db3d21c2bfc5bb283081755b978eb9644b0b26871866a0296dce198639fa) (ledger `6492430`, 8.50 test USDC for a 100.00 GHS invoice created on `https://sottolink.vercel.app`, automatically matched and marked paid with live receipt [`rcpt_UPZULQ43E9969226ZRFRF2MBXE`](https://sottolink.vercel.app/receipt/rcpt_UPZULQ43E9969226ZRFRF2MBXE))
- **Full run on the test network (ledgers 6492406 to 6492411):** setting up the program (`init`), a payment to a `W...` address, recording an invoice (`register_invoice`), paying an invoice (`pay_invoice`), a refund (`refund`), moving the money to the shop's account (`sweep`), and checking that an oversized refund returns "refund too large" (`Error(Contract, #7)`) before checking the remaining balance. All of these are listed in [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md).

## What is in this repository

```
contracts/sottolink   The shared payment program on Stellar, written in Rust (SottoLinkRouter: init, register_invoice, pay_invoice, refund, sweep, update_settlement)
packages/domain       The money rules: exact amounts in whole units (no rounding errors), invoice status changes, price quotes that expire, matching payments to invoices, and who is allowed to do what (owner, cashier, accountant); in the website, only the owner can request or approve refunds
packages/stellar      Builds and reads the W... payment addresses, reads payment records from Stellar (including the newer record format that carries the invoice number), and reads ledger times down to the millisecond
packages/db           How saved data is organized (PostgreSQL or the built-in PGlite), safe saving so no payment is counted twice, demo data, and daily reports
apps/web              The website for shops and customers: invoices, cashier screen, customer payment page (/pay/[token]), public receipts (/receipt/[token]), payments, review list, refunds, daily reports, and settings
apps/worker           The background tool that reads new Stellar payments and sends signed notices to other apps
scripts               Test network setup and verification scripts (deploy-testnet.ts, demo-e2e.ts)
```

## Try it on your computer

```bash
pnpm install
cp .env.example .env.local
# Set APP_SECRET in .env.local to any random text of 32 or more characters
# Leave DATABASE_URL empty to use the built-in database (PGlite) at ./.pglite
pnpm db:migrate
pnpm seed
pnpm dev
```

Open `http://localhost:3000` and sign in with any demo account (password `sottolink-demo`):
- Owner: `owner@sottolink.test`
- Cashier: `cashier@sottolink.test`
- Accountant: `accountant@sottolink.test`

## How a payment moves through SottoLink

1. The shop creates an invoice in GHS. The app works out the amount in test dollars (test USDC). That amount is held for a limited time.
2. The invoice gets its own `W...` payment address. The customer opens the payment link or scans the QR code.
3. The customer pays from a Stellar wallet. The app prepares the exact transfer (amount, destination, fee) and the wallet signs it.
4. The app or worker reads the confirmed payment from Stellar, checks the amount and invoice number, and marks the invoice paid, partly paid, or sends it to the review list.
5. A receipt is created from the payment record, and the shop sees it in Payments and the daily report.

## Unfinished invoices and cashier carts

- An invoice you have not saved stays filled in while you move between pages of the app without reloading. Refreshing or closing the page warns you and can lose it. Choose **Save as draft** to keep it. Private customer details from an unfinished invoice are not put into the browser's storage.
- The cashier screen keeps its cart in the current browser tab, even after a refresh, until the checkout is created, the cart is cleared, or you sign out. The cart holds up to 50 items. Creating a checkout needs the browser tab's temporary storage to be turned on. If a product's name or price changes, or it is no longer sold, you must remove it and add it again.
- If the app cannot tell whether an invoice or checkout was saved, it asks you to check the invoice list before trying again. It does not send the same request again by itself.
- The invoice page hides the payment link, address and QR code once an invoice is paid, cancelled or past its due date. Only an invoice with a total above zero can be published.

## Checks and tests

The latest verification passed 90 automated application tests, typechecking across all six packages, and the production web build. Live browser checks also verified owner/cashier/accountant access, invalid input feedback, distinct catalog action labels, SKU searches, cancelled invoice payment controls, and protected routes. Public invoice responses no longer expose merchant-only customer contact details or notes. The separate Circle shop is now set up on the live app, as described above.

```bash
pnpm test                                                          # 87 tests: domain (28), stellar (12), db (16), web (30), worker (1)
pnpm typecheck                                                     # Checks the code in all 6 parts of the project for mistakes
pnpm --filter @sottolink/web build                                 # Builds the website the way it runs live (all pages and the services behind them)
pnpm contract:test                                                 # 6 tests for the Stellar payment program in contracts/sottolink
pnpm --filter @sottolink/worker exec tsx ../../scripts/demo-e2e.ts # Full demo run: matching payments, a refund, and the report
pnpm test:e2e                                                      # Browser checks (needs the built website running on port 3000)
```

## What is simulated or not built yet

We only claim what the code really does. Here is what is not real or not finished:

- **The exchange rate is a fixed sample value.** Price quotes use `FX_RATE_SCALED` (default `0.085` USDC per GHS). A quote expires after a set time, and the customer must agree before a new quote is used. The rate does **not** come from a live price source.
- **The live shared shop uses a test dollar token we made.** Official Circle test USDC is used only in the separate Circle shop on the live app. Both shops are on the test network, so no real money is used.
- **Paying with a fingerprint or device sign-in, or having someone else pay the network fee, is not built.** The payment page (`/pay/[token]`) shows the invoice's `W...` address, the exact amount, a QR code, and a wallet button that asks a browser wallet to approve the prepared payment. A payment on the test network was approved with a test account that had practice funds; approving a payment through a browser wallet extension has not been checked yet. Customers can also pay with Stellar's own tools.
- **Notices to other apps are only retried while the background tool is running.** `apps/worker` adds a check to these notices so other apps can tell they came from SottoLink, and it checks them for repeats. It can send pending notices once (`webhooks-once` mode). It does not run on a timer by itself, so it needs a tool that starts it on a schedule or `pnpm worker`.
- **Refunds paid out from the website on the test network are switched off by default.** To turn them on, set `ENABLE_TESTNET_PAYOUTS=true` and `REFUND_PAYOUT_SECRET`. They only go to normal Stellar accounts that start with `G...`. For real use, the shop would sign the refund from its own wallet, or call `SottoLinkRouter::refund` directly.
- **Paying out to local money (SO-14) and repeat billing are not built in this version.**
- **Editing a saved product is not built.** Owners and cashiers can add products to the catalog and archive them. To change a product's name or price, archive it and add a new one.

- **A discount cannot be bigger than the amount it is taken from.** If a line discount is bigger than that line, or the invoice discount is bigger than the amount left after line discounts, the form shows a message next to that discount and will not save or publish. The server refuses the same amounts. A discount equal to the full amount can be saved as a draft, but it cannot be published because the total is zero. The cashier checkout does not offer a discount box.
- **Rejected payments stay on the review list.** A payment that was sent to the wrong place, or that could not be matched to an invoice, is shown on Payments and on Exceptions. It is not credited, and it is not removed. Payments that were turned away are listed separately from those still waiting for review.
- **Cashiers can add and archive products.** Accountants cannot change the catalog.

See [`docs/STELLAR_2026.md`](docs/STELLAR_2026.md), [`docs/COMPATIBILITY.md`](docs/COMPATIBILITY.md), and [`docs/BUILD_STATUS.md`](docs/BUILD_STATUS.md) for full details.
