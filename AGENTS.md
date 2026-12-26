# SottoLink — Agent build specification
Version 3.0 | Proposed requirements | Testnet-first

## DoItWell — project-scoped design workflow

For substantial changes to SottoLink's user-facing experience, use `$doitwell` (or read [.agents/skills/doitwell/SKILL.md](.agents/skills/doitwell/SKILL.md) directly if named skills are unavailable). Select greenfield, redesign, feature development, or audit and polish based on the task; read the appropriate playbook and design-execution guidance. The repository includes the full skill and its catalog snapshot from [DoItWell commit 687e7e6](https://github.com/dcablorh/doitwell/tree/687e7e6bc31efd4f81271da4665e54c58fc9ac02). Consult the latest authorized [canonical catalog](https://github.com/dcablorh/doitwell/blob/main/MASTER_SKILLS.md) when available; otherwise use the bundled snapshot. Do not install the entire catalog.

Preserve [DESIGN.md](DESIGN.md) as SottoLink's current design authority and the shared Next.js, Tailwind and React components. Research relevant references, plan in-scope routes and actual interface states, adapt only useful resources, then implement, render, critique, fix and retest. Cover merchant navigation, invoice composer, POS, payments, exceptions, refunds, reports, settings, public checkout and receipts as relevant; verify 360, 768 and 1440px layouts, keyboard/focus, labels, reduced motion, validation and pending/error states. No visual change may obscure the asset, network, exact amount, fee, quote expiry, permission or ledger-confirmed status. Use synthetic/testnet fixtures and preserve all authorization and settlement safeguards. Audit-only and planning requests remain read-only; do not rename the product or change its established brand without approval.

This workflow supplements, and does not replace, the engineering and security requirements below.


# Agent execution contract
You are the lead product engineer. Implement the product in this repository from zero to a verified release. Do not merely return a plan. Inspect existing files, git status, installed tools and credentials first; preserve unrelated changes. Create an implementation ledger in docs/BUILD_STATUS.md with requirement IDs, dependencies, status, test evidence and blockers. Use small reviewable commits; never claim a commit, deployment or test succeeded without checking its result. Do not push, spend funds, publish secrets or deploy mainnet without authorization. Work through phases in order; continue independent work when blocked. Ask only for essential decisions or credentials. Never fabricate integrations, transaction hashes, users or screenshots.
# Repository and stack
Use a TypeScript monorepo with pnpm workspaces: apps/web (Next.js App Router), apps/worker (ledger indexing and jobs), packages/ui (tokens and components), packages/domain (schemas and money types), packages/stellar (network adapter), contracts/ (Rust Soroban workspace), docs/, tests/e2e/. Use PostgreSQL with migrations, Zod validation, accessible Radix primitives or equivalent, Tailwind CSS variables, Vitest, Playwright and Rust contract tests. Pin mutually compatible versions after checking official docs; record versions and decisions in docs/ADR/. Prefer a modular monolith over premature microservices. Provide .env.example, Docker Compose for local database, seed command, and scripts for lint, typecheck, test, build, contract test, testnet deploy and smoke test. No secret in browser bundles or git. Use testnet by default and visibly label it.
# Skills and documentation workflow
Inspect installed coding-agent skills and use relevant ones only when available: frontend design, accessibility, browser testing, smart contract development, security review, database migrations and deployment. Read their instructions before use. Do not invent skill names or assume installation. If unavailable, perform the equivalent checks manually. Consult https://developers.stellar.org/docs for network, RPC, authorization, contract storage, token interface and fee sponsorship; https://github.com/stellar/rs-soroban-sdk for SDK examples; https://nextjs.org/docs, https://www.postgresql.org/docs/, https://playwright.dev/docs/intro, https://www.w3.org/WAI/WCAG22/quickref/ and https://cheatsheetseries.owasp.org/. These are reference entry points, not independently verified current feature support. Verify protocol versions and network availability with a minimal spike before using muxed contract addresses, passkeys, oracle feeds or new timestamp capabilities. Record source URL, version, result and fallback in docs/COMPATIBILITY.md. Never copy another hackathon project.
# Universal interaction and visual quality
Build responsive layouts at 360, 768 and 1440px. Desktop navigation uses a 232px sidebar, compact top bar and content max width 1440px; mobile uses a compact header and drawer or bottom navigation for primary actions. Use 4px spacing base, 8/12/16/24/32/48 spacing, 12px card radius, 8px controls, 44px minimum touch targets. Typography: 32/40 page title, 24/32 section, 16/24 body, 13/18 metadata; tabular numerals for money. Use restrained borders, one primary action per view, intentional gradients and original product-specific illustrations per DESIGN.md; reject generic AI visuals. Provide keyboard navigation, visible focus, WCAG AA contrast, reduced motion, accessible charts and screen reader labels. Motion 120-220ms for feedback and transitions; never delay financial confirmation for animation. Every screen must implement loading, empty, populated, validation error, network error, permission denied and retry states. Keep draft input on recoverable errors. Never display success before finalized ledger evidence. Show currency, network, timestamp, fee and status explicitly. Confirm irreversible actions with exact amount and destination. Use real product copy, no lorem ipsum or dead buttons.
# Shared backend and security rules
All mutations require authenticated actor, tenant membership and scoped permission; contract authorization is independent of API authorization. Validate schema, integer token units and asset identity; never use floating point for settlement. Use database unique constraints for idempotency, transactional outbox for notifications and cursor-based ledger ingestion with replay. Store transaction hash plus operation/event index, network and ledger sequence. Treat submission timeout as unknown, query ledger before retrying. Encrypt sensitive data with managed keys; redact logs, rate limit, enforce CSRF/session controls, audit access and verify signed webhooks. Keep signing keys out of backend except explicitly scoped sponsor keys. Document trust boundaries, recovery, retention and threat model. Test cross-tenant isolation, replay, double spend, unauthorized calls, stale quotes, overflow, timeout, duplicate events and concurrent requests. Do not claim compliance or privacy without evidence.
# Delivery gates
Phase 0: inspect repo, create ADRs, confirm protocol support, scaffold and run CI. Phase 1: build contract state machine and domain schemas; unit tests and invariants pass. Phase 2: build APIs, database and indexer; integration tests pass. Phase 3: deliver complete vertical slice with UI and testnet evidence; browser tests pass. Phase 4: implement remaining P0 then P1 modules, accessibility and responsive polish; all acceptance criteria mapped to tests. Phase 5: add P2 integrations only with verified partners and approvals; otherwise label blocked. Phase 6: security review, operational runbooks, backup/restore drill, monitored pilot and release checklist. Hackathon priority: complete a narrow P0 slice first; never fake future features. Deliver README with clean-clone setup, architecture diagram, contract IDs, network, reproducible transaction hashes, demo script, known limitations, screenshots, test results and feature matrix. For each module record actual evidence in docs/BUILD_STATUS.md. End each phase with a working build and report remaining gaps.

# Product-specific design direction
Friendly but professional merchant operating system. Canvas #FAF8F4, surface #FFFFFF, ink #24221F, accent #A45C27, muted #716A62, border #E8E0D6. Inter or equivalent, large amounts and simple labels. Merchant home: today sales, outstanding invoices, refunds and quick create. Invoice composer uses line-item rows, live totals and preview. Checkout is mobile-first with merchant identity, local price, USDC amount, rate expiry, wallet action and receipt. POS uses large keypad, cart and QR screen with live confirmation; cashier cannot access treasury or refunds unless permitted. Use clear offline state: draft allowed, payment confirmation requires network evidence.
# Core implementation sequence
Create merchant and store, invoice draft with integer totals and unique opaque public ID. Quote local currency to USDC with rate source, expiry and rounding; never imply fiat settlement. Generate payment link and QR. Verify muxed routing support with SDK and network; fallback to explicitly supported unique reference mechanism and disclose it. Index successful finalized transfers, validate asset issuer, destination, network and reference, then allocate idempotently. Handle underpayment, overpayment, late payment, wrong asset and unknown reference through exception queue; do not silently credit another invoice. Refund only against verified receipts with cumulative cap and authorization. Receipt includes ledger evidence; customer contact is optional and private. Demo three invoices to one merchant, partial payment, duplicate event, automatic reconciliation and refund. Test quote expiry, concurrent payments, wrong issuer, cashier restrictions and webhook replay.
# Routes and service boundaries
/dashboard, /invoices, /invoices/new, /invoices/[id], /payments, /exceptions, /refunds, /pos, /catalog, /reports, /settings, /developers, /pay/[token], /receipt/[token]. API resources: stores, invoices, fx-quotes, checkout-intents, payments, allocations, refunds, receipts, shifts, products, webhook-endpoints. Proposed contract functions only where needed: register_invoice, accept_payment, refund; compare native payment routing before adding custody. Future: recurring billing, multi-store, SDK, inventory and licensed MoMo/bank settlement. Never present simulated MoMo as real.

# Full product requirements (retained from v2)
 SottoLink | Master product specification
 Merchant checkout and automatic reconciliation

 Version 2.0 / 24 December 2026 / Development proposal, not implemented functionality

 Product mission
 A merchant issues three GHS-priced invoices; customers pay USDC through links or QR; the merchant
 sees each confirmed payment matched to the correct invoice and exports a daily report.

 Target customers
 Ghanaian SMEs, online sellers, freelancers, retail cashiers, accountants and commerce platforms.

 Success measures
 Checkout completion, reconciliation accuracy, time to confirmation, exception resolution, repeat
 merchants.

 Commercial model
 Free entry tier, transparent transaction or subscription pricing, paid reconciliation/API tools; partner fees
 disclosed.

 Release philosophy
 P0: working testnet core and adversarial tests. P1: complete user experience and operational tools. P2:
 commercial integrations and production readiness. All are planned; only verified features may be
 advertised as working.

 Document map
 2: delivery phases. 3-9: detailed functional requirements. 10: architecture and data. 11: interface and
 interaction. 12: security and testing. 13: launch and judging evidence.

 Delivery phases and dependencies
 Phase 01 / Foundation
 Set up independent repository, CI, environment configuration, typed schemas, roles, design tokens and
 testnet fixtures. Verify SDK and protocol capabilities before committing to a mechanism.

 Phase 02 / Core transaction engine
 Implement first six functional modules with contract and integration tests; define state transitions,
 authorization and integer arithmetic before UI integration.

 Phase 03 / Reliability and differentiation
 Implement modules 7-9 and all relevant failure/recovery paths; test ledger reconciliation, security
 boundaries and deterministic outcomes.

 Phase 04 / Complete experience
 Implement module 10 and user-facing portions of all earlier modules; mobile layouts, accessibility, loading
 and error states; run end-to-end tests.

 Phase 05 / Commercial operations
 Implement modules 11-13, analytics, reporting, integrations and operational controls; validate demand with
 target customers.

 Phase 06 / Production and expansion
 Implement module 14 and partner-dependent capabilities; independent security review, legal assessment,
 incident response and monitored pilot.

 Hackathon deadline: 29 December 2026, 20:00 UTC per supplied blueprint. Prioritize a complete P0
 vertical slice and evidence; do not promise all phases in five days.

 Functional requirements / 01-02
 SO-01 | Merchant onboarding
 Priority: P0. Create store, set display currency, connect settlement wallet, invite owner/cashier/accountant,
 configure branding and receipt details; verify wallet ownership.

 Acceptance criteria
 Cashier cannot change settlement destination; cross-store reads fail.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-02 | Invoice composer
 Priority: P0. Add line items, quantity, discount, tax configuration and due date; calculate totals in integer
 minor units; assign unique reference; preview and publish immutable invoice version.

 Acceptance criteria
 Rounding and discounts tested; edits after payment create adjustment not overwrite history.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 03-04
 SO-03 | Payment links and QR
 Priority: P0. Generate opaque invoice URL and QR, share via messaging, support expiry and copyable
 fallback; route using verified supported muxed addresses or explicit reference.

 Acceptance criteria
 Three invoices to same merchant route correctly; invalid reference enters exception queue.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-04 | FX quote service
 Priority: P0. Convert local price to USDC using timestamped reference, disclose rate, fees and expiry; lock
 quote per payment attempt; refresh only with customer consent.

 Acceptance criteria
 Stale quote cannot authorize new payment; show exact USDC amount and rounding.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 05-06
 SO-05 | Customer checkout
 Priority: P0. Mobile page shows merchant identity, invoice summary, amount, network and wallet options;
 passkey/sponsored flow where supported; no forced account for basic checkout.

 Acceptance criteria
 Customer can cancel, retry or recover pending payment without duplicate charge.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-06 | Payment verification
 Priority: P0. Index finalized successful transactions, validate network, asset, destination, reference and
 amount; durable cursor and unique event identity; never trust screenshot or client callback.

 Acceptance criteria
 Replay events and restart indexer without duplicate credits; wrong asset not marked paid.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 07-08
 SO-07 | Reconciliation engine
 Priority: P0. Allocate verified payments to invoice, track expected/received/outstanding, partial payments,
 overpayment, late payment and ambiguous reference; provide manual review with audit trail.

 Acceptance criteria
 Exact, partial, late and duplicate cases produce correct status and totals.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-08 | Refunds and adjustments
 Priority: P0. Owner approves refund against verified payment, enforce cumulative refund cap, confirm
 destination and asset, show pending/confirmed status; record reason and credit note.

 Acceptance criteria
 Concurrent refunds cannot exceed received amount; cashier cannot bypass approval.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 09-10
 SO-09 | Receipts and notifications
 Priority: P0. Issue receipt only after verified settlement; include invoice ID, asset, amount and transaction
 reference; send opt-in email/message notifications; hide sensitive line items from public URLs.

 Acceptance criteria
 Receipt verification works without exposing private customer details; retries deduplicate.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-10 | Cashier POS
 Priority: P1. Fast amount entry, reusable QR, product search, cart, shift start/end and confirmed payment
 screen; low-bandwidth mode and clear offline status.

 Acceptance criteria
 Offline UI never claims payment confirmed; shift totals reconcile to verified events.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 11-12
 SO-11 | Catalog and recurring billing
 Priority: P1. Products, variants, stock indicators, reusable links, recurring invoice drafts and reminders; no
 automatic debit without explicit authorization.

 Acceptance criteria
 Archived product cannot be sold via stale link; recurring job creates one invoice per period.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-12 | Merchant analytics
 Priority: P1. Daily sales, net refunds, outstanding invoices, conversion funnel, store comparison and
 downloadable accounting report; distinguish local estimates from settled asset totals.

 Acceptance criteria
 Reports reconcile to payment/refund ledger; date boundaries honor merchant timezone.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Functional requirements / 13-14
 SO-13 | Developer integrations
 Priority: P1. Checkout SDK, signed webhooks, sandbox, API keys with scopes, idempotent invoice
 creation, delivery logs and retry controls; later commerce plugins.

 Acceptance criteria
 Webhook replay and key revocation tested; secrets never exposed to browser.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 SO-14 | Local settlement expansion
 Priority: P2. Licensed partner MoMo/bank payouts, merchant verification, payout quotes, settlement status
 and exception support; multi-store controls and fraud monitoring.

 Acceptance criteria
 Partner sandbox and legal review required; do not represent GHS display as actual MoMo settlement.

 Implementation contract
 Expose explicit status and permitted actions; validate inputs server-side and enforce financial invariants at
 the contract boundary where applicable. Persist an audit event with actor, entity ID, action, timestamp and
 outcome. Provide actionable errors without leaking secrets. Add unit, integration and role-boundary tests
 for this module.

 Architecture, data and interfaces
 System boundaries
 Responsive TypeScript web application; typed API service; PostgreSQL for operational metadata;
 background ledger indexer and durable job queue; Rust/Soroban contracts for enforceable on-chain rules;
 Stellar RPC and asset contracts. Keep signing in user-controlled wallets or reviewed passkey accounts.
 Relayer sponsors fees only under explicit bounded policy.

 Data model
 merchant, store, membership, invoice, invoice_line, quote, payment_attempt, ledger_event, allocation,
 refund, receipt, webhook_delivery. Each record has stable ID, tenant scope where relevant,
 created/updated timestamps and version. Monetary values use integer base units and explicit asset IDs.
 Ledger events use unique network/transaction/event identity.

 State machine
 draft > open > partially paid > paid; expired/late/overpaid/review paths; refund status tracked separately.
 Reject invalid transitions, use optimistic version checks for concurrent updates and reconcile authoritative
 on-chain outcomes.

 Contract surface
 optional invoice receiver, payment reference registration, refund authorization if contract custody is used;
 read payment mapping. Proposed names, subject to SDK verification; define authorization, storage TTL,
 resource limits, events and error enums before implementation.

 API surface
 POST /invoices; POST /checkout/{id}/quote; GET /invoices/{id}/status; POST /refunds; GET /reports/daily.
 Return typed status/error codes, enforce scoped authentication and idempotency for writes. Transaction
 preparation must not imply settlement.

 Deployment
 Separate local, testnet and production configuration; migrations, contract IDs, asset IDs and deployment
 scripts tracked by environment. CI runs formatting, lint, contract tests and web tests.

 Interface and interaction specification
 Design direction: restrained premium fintech, #a45c27 accent, neutral surfaces, clear typography, tabular
 financial values and accessible contrast. Desktop sidebar and mobile navigation; no decorative animation
 that obscures transaction status.

 Merchant onboarding
 Provide a dedicated screen or contextual panel for this workflow. Create store, set display currency,
 connect settlement wallet, invite owner/cashier/accountant, configure branding and receipt details. Show
 primary action, current status, validation feedback and a recoverable error state.

 Invoice composer
 Provide a dedicated screen or contextual panel for this workflow. Add line items, quantity, discount, tax
 configuration and due date. Show primary action, current status, validation feedback and a recoverable
 error state.

 Payment links and QR
 Provide a dedicated screen or contextual panel for this workflow. Generate opaque invoice URL and QR,
 share via messaging, support expiry and copyable fallback. Show primary action, current status, validation
 feedback and a recoverable error state.

 FX quote service
 Provide a dedicated screen or contextual panel for this workflow. Convert local price to USDC using
 timestamped reference, disclose rate, fees and expiry. Show primary action, current status, validation
 feedback and a recoverable error state.

 Customer checkout
 Provide a dedicated screen or contextual panel for this workflow. Mobile page shows merchant identity,
 invoice summary, amount, network and wallet options. Show primary action, current status, validation
 feedback and a recoverable error state.

 Payment verification
 Provide a dedicated screen or contextual panel for this workflow. Index finalized successful transactions,
 validate network, asset, destination, reference and amount. Show primary action, current status, validation
 feedback and a recoverable error state.

 Reconciliation engine
 Provide a dedicated screen or contextual panel for this workflow. Allocate verified payments to invoice,
 track expected/received/outstanding, partial payments, overpayment, late payment and ambiguous
 reference. Show primary action, current status, validation feedback and a recoverable error state.

 Refunds and adjustments
 Provide a dedicated screen or contextual panel for this workflow. Owner approves refund against verified
 payment, enforce cumulative refund cap, confirm destination and asset, show pending/confirmed status.
 Show primary action, current status, validation feedback and a recoverable error state.

 Receipts and notifications

 Provide a dedicated screen or contextual panel for this workflow. Issue receipt only after verified
 settlement. Show primary action, current status, validation feedback and a recoverable error state.

 Cashier POS
 Provide a dedicated screen or contextual panel for this workflow. Fast amount entry, reusable QR, product
 search, cart, shift start/end and confirmed payment screen. Show primary action, current status, validation
 feedback and a recoverable error state.

 Global interaction rules: keyboard navigation, visible focus, skeleton loading, empty states with next action,
 confirmation for irreversible actions, copyable transaction IDs, responsive tables and reduced-motion
 support.

 Security, reliability and verification
 Threat model
 Untrusted browser, malicious tenant, compromised relayer, replayed events, stale data, malicious
 counterparties and unavailable RPC. Document what is public, encrypted and trusted.

 Authorization
 Deny by default; enforce tenant and role boundaries on every API; require contract authorization for asset
 movement. Never store wallet private keys on server.

 Financial invariants
 Conservation of funds, no double claims or credits, bounded refunds, exact integer arithmetic, atomic
 operations where required and deterministic state transitions.

 Operational resilience
 Durable event cursor, retries with backoff, dead-letter queue, reconciliation jobs, RPC outage indicators
 and direct recovery instructions. Monitor error rate and queue lag.

 Test matrix
 For every feature run happy path, invalid input, unauthorized actor, replay, concurrent request, network
 failure and recovery tests where applicable. Add property tests for balances and state transitions.

 Release gate
 Clean clone builds; no secrets in repository; dependency review; documented known limitations;
 independent audit before real funds. Verify supported protocol, passkeys, asset and oracle capabilities on
 target network.

 Launch, impact and judging evidence
 Pilot and impact
 Recruit 5-10 consenting target users for interviews and supervised testnet trials. Record baseline workflow
 time and errors, then compare against the product. Proposed measures: Checkout completion,
 reconciliation accuracy, time to confirmation, exception resolution, repeat merchants. Report sample size
 and observed results, not invented traction.

 Demo script
 A merchant issues three GHS-priced invoices; customers pay USDC through links or QR; the merchant
 sees each confirmed payment matched to the correct invoice and exports a daily report. Show the actual
 contract IDs and transaction hashes, then demonstrate one rejected unauthorized or invalid action and one
 recovery path. Keep demo under three minutes if submission rules permit.

 Judging evidence
 Working product (30): reproducible deployment and live transaction evidence. Innovation (25): explain the
 distinctive mechanism and its limits. Market fit (25): customer interviews and baseline comparison. Code
 quality (20): tests, architecture, security and clean-clone setup. Rubric taken from supplied blueprint, not
 independently verified.

 Definition of done
 Feature has reviewed code, passing acceptance tests, complete UI states, documented trust assumptions
 and reproducible evidence. Mark each feature planned, implemented, tested or deployed; only deployed
 and verified flows appear in the submission as working.

 Sources and assumptions
 Based on the supplied 2026 Major Blockchain Hackathon Winners / Stellar Full Orbit Blueprint, sections 1
 and 5, and the prior five-page product blueprint. Expanded requirements, architecture, priorities and
 metrics are proposed design decisions. No repository, protocol compatibility, external partner or market
 demand has been independently validated.



# 2026 Stellar protocol implementation mandate (v4; overrides conflicting earlier assumptions)
Official Stellar software-version records confirm Protocol 30 mainnet activation on November 23, 2026. Start with Rust SDK 30.0.0, CLI 30.0.1 and JS SDK 17.4.0 as documented baselines; check current patches and pin tested versions. Verify RPC network identity, protocol, SDK feature exposure and resource limits before coding. Use testnet, not mainnet funds.
## Protocol coverage and ownership
- P25 CAP-74 BN254 and CAP-75 Poseidon/Poseidon2: CloakPay proof verification and payroll commitments; SealQuote sealed quotes; SottoLink invoice commitments. Use canonical field encoding, domain separation, random salts and cross-language test vectors. Poseidon is a hash primitive, not encryption.
- P26 CAP-80 additional BN254 operations: CloakPay proof verifier optimization; measure actual costs. CAP-82 checked 256-bit arithmetic: SealQuote settlement calculations and overflow tests. CAP-78 limited TTL extensions: all projects, test expiry and restoration. CAP-79 muxed address conversion: SottoLink address handling, verify supported address types. CAP-73 SAC balance creation: evaluate recipient onboarding where applicable. CAP-77 network-configured freezes are validator/network controls, not an application freeze API.
- P27 CAP-71 authentication delegation and address-bound credentials: CloakPay scoped payroll approvals, SealQuote trading mandates, SottoLink cashier permissions. Prove scope, expiry, revocation and replay rejection; use supported credential formats. P-256 passkey verification predates 2026 (P21); integrate it with new account authorization rather than claiming it is new.
- P28 CAP-85 externally managed executables: SottoLink merchant account fleet upgrade pilot, CloakPay tenant vault fleet as later work. Require authorized upgrade, migration tests and documented rollback limits. CAP-86 sparse symbol-keyed maps: versioned contract state migration across all three. CAP-83 consensus improvements are network-level benefits, not app features.
- P29 security release: no new CAPs; use patched compatible software.
- P30 CAP-84 muxed contract W addresses: SottoLink primary integration, CloakPay treasury deposit routing. CAP-87 ML-DSA signature verification: CloakPay treasury approval and SealQuote institutional authorization pilot. CAP-88 millisecond ledger timestamps: SealQuote auction evidence, SottoLink receipt indexing. Verify contract-level clock exposure; legacy closeTime remains seconds. Do not promise millisecond execution or faster finality. ML-DSA protects selected contract authorization, not all Stellar transactions; network signatures remain Ed25519.
## Mandatory implementation and evidence workflow
Create docs/STELLAR_2026.md with CAP, feature owner, user benefit, exact SDK API, network, contract ID, test cases, transaction hashes, measured resource cost, status and limitations. Create isolated compatibility spikes before integrating. Keep unsupported features marked blocked; never replace a native feature with a mock and claim native support. Record successful and rejected transactions, clean-clone commands and reproducible test fixtures. Include a protocol feature panel in the demo and README linking actual evidence. Test wrong network, malformed input, replay, insufficient balance, unauthorized calls, expired authorization, resource exhaustion and recovery. Benchmark fees and ledger confirmation using observed values, not promises. Prioritize the project-specific P0 integrations below; complete advanced features after the working vertical slice. No protocol coverage target overrides correctness or security.
## Official references
https://stellar.org/protocol-upgrades
https://stellar.org/blog/developers/introducing-bell-protocol-30-on-stellar
https://stellar.org/blog/developers/introducing-adapter-protocol-28-on-stellar
https://github.com/stellar/stellar-docs/blob/main/docs/networks/software-versions.mdx
https://developers.stellar.org/docs

## SottoLink implementation backlog
P0: implement CAP-84 W-address invoice routing; allocate unique 64-bit invoice IDs, validate network and contract identity, map incoming payment events to invoices, and reconcile partial, duplicate and overpayments idempotently. Test two invoices sharing one contract and reject unknown IDs. Confirm asset transfer path preserves muxed identifier; do not simulate W routing with memo-only transfers. P0: CAP-71 delegated cashier permissions with refund limits and expiry; passkey checkout and bounded fee sponsorship. P1: Poseidon invoice metadata commitments with canonical encoding and salt; prove invoice integrity without publishing line items. Public amounts remain visible. P1: CAP-88 millisecond receipt indexing with actual ledger timestamp, not client time. P1: CAP-85 fleet upgrade pilot with two merchant instances, explicit admin approval and preserved balances; CAP-86 migration tests for old and new invoice records. P2: ML-DSA merchant treasury approval if justified; external MoMo settlement requires verified partner integration. Demo: three customers pay distinct W addresses, automatic reconciliation, partial payment and duplicate event handling, unauthorized refund rejection, and downloadable receipts.
