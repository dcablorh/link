# SottoLink

SottoLink issues GHS-priced invoices, prepares Stellar Testnet checkout transactions, and reconciles finalized payments to invoice references.

[Open the standalone walkthrough](docs/sottolink-walkthrough.html) in a browser to explore all screens offline. The walkthrough uses example records and never contacts a wallet or a ledger. [Design decisions](DESIGN.md) and [build status](docs/BUILD_STATUS.md) document the app and its remaining release work.

## Run locally

Use Node.js 22 or later and pnpm 9.15.9. From a clean clone, run the following in PowerShell.

```powershell
pnpm install --frozen-lockfile
$env:PGLITE_DIR = Join-Path $PWD '.pglite'
pnpm db:migrate
pnpm seed
pnpm dev
```

Open [localhost on port 3000](http://localhost:3000). The sign-in screen offers the three seeded demo roles. The shared demo password is `sottolink-demo`. An empty `DATABASE_URL` selects local PGlite. For PostgreSQL, start the database from Docker Compose and set `DATABASE_URL` for the web and worker processes. Use a separate database and identity configuration for any shared deployment.

## Architecture

```mermaid
flowchart LR
  Merchant[Merchant workspace] --> Web[Next.js app and API]
  Buyer[Customer checkout] --> Web
  Buyer --> Wallet[Browser wallet]
  Wallet --> RPC[Stellar Testnet RPC]
  Web --> DB[(PostgreSQL or PGlite)]
  Worker[Ledger indexer] --> RPC
  Worker --> DB
  DB --> Receipt[Verified receipt and report]
```

The web app prepares an unsigned SAC transfer. The wallet signs for Testnet and submits the signed transaction. Reconciliation independently verifies ledger events, maps the CAP-84 reference and issues the receipt. Local PGlite supports polling from the web process. Shared PostgreSQL environments should run the dedicated worker.

## Verify

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Run browser tests against a running seeded app. Set `SOTTOLINK_E2E_URL` to override the default local URL. Set `SOTTOLINK_E2E_ROUTING=1` only when a Testnet routing contract is configured. Playwright can use installed Edge when `SOTTOLINK_E2E_CHANNEL=msedge`.

The live CAP-84 smoke used the native XLM SAC on Testnet and a disposable faucet-funded payer. It finalized checkout transaction `eedb727dedc0971b04190df1f5e9ca3e1b9705649d20b1e9e33183a6fb58e91f` in ledger `6454976`, matched reference `1` and produced a public receipt. [Reproduction and fees](docs/STELLAR_2026.md)

## Demo and feature status

1. Open the merchant demo, sign in as Owner, then open Invoices to compose a GHS-priced draft.
2. Publish the draft, share its link or use POS to create a checkout. A configured Testnet receiver is required for payment preparation.
3. Review the amount, destination and fee in checkout. The verified smoke script reproduces payment and receipt creation using the disposable Testnet fixture.
4. Open Payments or Reports to see matched transfers and export a CSV. Use the Cashier role to check the owner settings boundary.

| Feature | Current evidence |
| --- | --- |
| Invoices, quotes, links and receipts | Domain and database tests, plus one finalized live CAP-84 checkout |
| Browser wallet | Varial signing integration and no-extension browser state. Real extension approval remains unverified |
| Merchant pages | POS, catalog, reports, settings and API key management |
| Testnet asset and contracts | Native one-stroop XLM fixture. Merchant receiver contract deployment, USDC checkout and contract tests remain pending |
| Production operations | Pilot, audit, licensed payout partners, and backup/restore evidence remain pending |

The price uses a disclosed fixture rate. The application does not provide fiat settlement.
