# Official Circle USDC on Stellar Testnet

New Circle workspace invoices use Circle's canonical Stellar Testnet USDC, not a project-issued lookalike:

- Issuer: `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- Stellar Asset Contract: `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- Official [Stellar documentation](https://developers.stellar.org/docs/build/agentic-payments/x402/quickstart-guide) and [Circle faucet](https://faucet.circle.com/).
- First fund XLM with Stellar Friendbot and establish a trustline to the exact issuer; then request test USDC from Circle. No real funds are involved.

## Safe deployment and activation

The previous shared shop uses a different, project-specific Testnet USDC issuer. It and its payment router, invoices, quotes, receipts and balances remain unchanged. Do not alter its issuer or deployment variables: a router's asset is set at initialization and the old issuer is not interchangeable with Circle's USDC.

Provision an independent Circle Testnet router, then a distinct merchant/store/owner login in the existing database. The command verifies Testnet identity, Protocol 30+, router owner, settlement and exact official SAC on-chain before writing any workspace. It refuses to reuse an existing merchant, store, router or email. Existing accounts remain legacy; the Circle workspace's new payments use Circle USDC. An authenticated user selects the Circle workspace by signing in with its separately provisioned email/password.

Example (all values are for a Testnet workspace; set secrets privately through your deployment configuration, not chat or GitHub):

```bash
export NEXT_PUBLIC_STELLAR_NETWORK=testnet
export CONFIRM_CIRCLE_WORKSPACE_PROVISION=yes
export CIRCLE_ROUTER_CONTRACT_ID="<verified separate Circle router>"
export CIRCLE_ROUTER_OWNER_ADDRESS="<new authorised G address>"
export CIRCLE_SETTLEMENT_ADDRESS="<new authorised G address>"
export CIRCLE_WORKSPACE_EMAIL="<dedicated new owner email>"
# Set CIRCLE_WORKSPACE_PASSWORD securely, minimum 16 characters.
# Set DATABASE_URL using the existing authorised host secret; never replace it.
pnpm --filter @sottolink/worker exec tsx src/cli.ts provision-circle-testnet
```

After this command creates the shop, the sign-in page of the app connected to that database shows the Circle workspace sign-in option. Otherwise that option stays hidden.

The public app will not automatically create this account on build; deployment operators must explicitly run provision against the intended datastore. It was provisioned in an isolated local database for QA; hosted database provisioning is not implied.

## Live setup on December 29, 2026

The separate Circle shop is now set up on the live app at `https://sottolink.vercel.app`. It uses new test network accounts and a new payment program that we made for it. It does not use the QA program or QA accounts listed below.

- Payment program: `CANPEX4EO2FAISSVQINTPVAVJBMETLA74LUAN25QLLB7IIZZSMES3WUN`
- Program owner: `GBTJXVLCG5TQJYVMBFKFIZMR625JGQLO6HFVN2IDYKY4U3KKPOZ6TX7T`
- Shop account that receives the money: `GBYAMPUA5TZV3UCTTT77ZYUMI76KPQSYL2UB2NLSUF7HZJL4SGXUFOBL`
- Upload of the program code: `341d94d14ef3dd156ea5f7fde4d77bbfc6df3631a35ef6b97038d26cd91f22cf`
- Creating the program: `fad0de3afeaef46b4687d52cf72f486e36c1c4643a69f424d18a2f9cfc6b990e` (ledger 6510868)
- Setting it up for official Circle test USDC: `dfb56c15db642be6805381b3fa847991c32894a0345f0924155b5fd670b8cdee` (ledger 6510872)
- Login for the Circle shop: `circle-owner@sottolink.test`. Its password is kept privately and is not in this repository.
- Live payment: `b3c59cb3b6de898372e085f5975ad8a1978471eebaca4612d6742d7fa3770e1d` (ledger 6510894). It paid a 1.00 GHS checkout (invoice number 15) with 0.085 Circle test USDC. The invoice was marked paid, and the receipt is `https://sottolink.vercel.app/receipt/rcpt_VE7F389RSG8PGRNAL9CWENU2SN`.

Before the setup, we tried it on a fresh copy of the live data on our own computer. It only added new records. On the live database, the first shop's records were the same before and after, apart from new payment-check progress notes. The first shop, its invoices, its receipt and its three logins still work. The setting that stops new invoices in the first shop (`CIRCLE_REQUIRE_NEW_INVOICES`) was not turned on. The live website code did not need to change, so it was not redeployed.

Per-network, exact-SAC and router durable indexer routes allow both workspaces to reconcile separately. The existing configured legacy route can inherit its old cursor; a new Circle workspace gets its own cursor starting at provisioning. Keep the old worker active for old invoices and receipts. Reports and CSV carry the exact asset identity; the two stores cannot read one another's invoices. Refund requests must match the verified invoice issuer and payment asset. The shared legacy automated payout key cannot submit Circle workspace refunds.

## Actual independent QA router

The separate router was deployed on Stellar Testnet using the existing verified WASM hash, not a change to the legacy contract:

- Router: `CBSL2LADKFGQV6GM5LTDGPVYI6Y62UKKI2EEQVABNXP2HAAVGKJEJZ2F`
- Owner/settlement QA public address: `GBFPETNFW3UAKI627RUGEBM2K6XQR5QYNOQ3VTYCJPM7UJPRONJJGBCY`
- Deployment transaction `a429ef923f3a62793366f50d7c8da36be6c386b339a7c5da3410b16e9a388569`, ledger 6509379.
- Initialization to official Circle SAC: `46beb2deb2183adadf38b3078be8d3a6821d17c12ce3f1171be22a989c67410e`, ledger 6509380.

This QA owner and router are not authorized for any production or mainnet activity. Hosted activation must use an owner-controlled approved router and settlement address.

## Real Circle Testnet payment evidence, isolated local app (29 December 2026)

These are actual signed, finalized transactions on Stellar Testnet; the invoice and receipt records were persisted by the isolated local SottoLink build, not published to the existing hosted merchant.

| Scenario | Actual transaction | Ledger | Application result |
|---|---|---:|---|
| 1.00 GHS invoice #1, exact 0.0850000 Circle test USDC | [305e70d2…](https://stellar.expert/explorer/testnet/tx/305e70d288d4af3fbbed47ce0f29fe0511573f5260d9313218237c51f36f264c) | 6509420 | Paid, one verified receipt; repeated indexing did not create another receipt, and repeat payment preparation was refused. |
| 2.00 GHS invoice #2, first half 0.0850000 Circle test USDC | [8e89a60f…](https://stellar.expert/explorer/testnet/tx/8e89a60f322b5a297f88091fb9f1e7a2b6ad1b23e2bfe1d479b3cb1df3ee98a5) | 6509425 | Partially paid, one verified receipt. |
| Customer-approved quote refresh and remaining 0.0850000 Circle test USDC | [fe9c433d…](https://stellar.expert/explorer/testnet/tx/fe9c433dab6b77d7c102d66a3780b5768d28ede3d204c834d7b479d481943e75) | 6509430 | Paid, two distinct verified receipts, actual total 0.1700000. |
| Separate invoice #3, cancelled after quote | No transfer | — | Prepare denied as INVOICE_NOT_PAYABLE; zero receipts. |

Before signing, the test checked the prepared transaction's source, single transfer operation, official SAC, precise amount and the new router's CAP-84 muxed invoice reference. Each credited receipt contained the same transaction hash and official asset issuer; the local public receipt rendered successfully. The old router/store/receipts were not changed. No real money, wrong asset transfer, or testnet payout refund was made.

For a repeat run, point the isolated local application at a disposable database with the provisioned Circle workspace, not the hosted database. The script `apps/web/scripts/verify-circle-testnet.mjs` requires local origin, explicit `CIRCLE_RUN_ACTUAL_TESTNET_QA=yes`, a dedicated payer secret file, router config JSON file, workspace login secret file and owner email. It verifies the exact transfer before signing and makes three actual Testnet transfers, so do not execute it as part of ordinary unit/CI tests. Set `CIRCLE_QA_ORIGIN`, `CIRCLE_QA_PAYER_SECRET_FILE`, `CIRCLE_QA_ROUTER_CONFIG_FILE`, `CIRCLE_QA_WORKSPACE_PASSWORD_FILE` and `CIRCLE_WORKSPACE_EMAIL` privately.

After the new workspace has been provisioned and its owner can sign in, optionally enable `CIRCLE_REQUIRE_NEW_INVOICES=true` in the hosted app. This explicit cutover stops creating or publishing **new** invoices in the historical sample store; previously published invoices, quotes, payments, and receipts remain unchanged. The switch does not activate if the Circle workspace and owner membership are absent. Do not change `SETTLEMENT_ASSET_ISSUER` or the old router when activating it.
