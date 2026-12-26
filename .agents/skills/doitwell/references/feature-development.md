# Feature development — add new functionality within a current product


**Shared execution gate:** Read the relevant portions of [Design execution](design-execution.md). For substantial new screens, inspect actual product/analogous flows and visual references, plan the feature's copy/assets/motion/states and verify it using appropriate checks, including a browser/simulator when live verification is needed. Use a scaled-down process for narrow fixes; do not redesign unrelated pages.

For substantial new screens without a project design system, establish a compatible canonical DESIGN.md as specified in section 5a; for narrower features, reuse existing foundations and extend only necessary variants and feedback states.

## Objective and boundaries
Build a complete, coherent feature that belongs to the existing product. Use for new screens, actions, settings, flows, widgets, onboarding steps or other user-facing additions. Do not redesign unrelated surfaces, adopt competing design systems, or expand scope without a reason and authorization.

## Phase 1 — Understand the feature and integration
1. Read product requirements, project instructions, DESIGN.md, relevant routes/components, API contracts, data models, authentication/authorization rules and adjacent features. Trace the actual user flow end to end.
2. State the user story, trigger, user role, preconditions, entry/exit points, business rules, acceptance criteria and relevant error cases. Identify missing service contracts or dependencies and raise blockers early.
3. Determine what existing components, tokens, patterns, validation mechanisms and tests can be reused. Search the actual codebase before sourcing anything new.
4. For a feature affecting data or permissions, plan safe migrations and server-side checks if in scope; distinguish test data from production. Do not bypass existing access controls or invent a real integration.

**Gate:** Feature contract is clear, dependencies understood, and scope boundaries explicit.

## Phase 2 — Select the smallest design/resource addition
1. Consult the master directory only for unmet needs: e.g. a complex dropzone or chart, an accessible dialog primitive, native interaction or agent approval state.
2. Compare existing implementations against 1–3 suitable alternatives; verify official docs, stack compatibility, licensing, security, accessibility and maintenance.
3. Define the feature layout, interaction sequence, and state matrix. Match existing tokens, component conventions, labels and navigation. Add shared primitives or tokens only when they provide reusable value.
4. Decide which resources are inspiration versus code/asset dependencies. Avoid changing the project's overall brand or motion style.

**Gate:** Chosen solution meets acceptance criteria with minimal unnecessary change and matches the existing product.

## Phase 3 — Implement the full interaction
1. Add or extend existing component/data layers following project conventions. Connect real backend/API state when available, including loading, error, success, empty, disabled and cancellation as relevant.
2. Implement validations, permissions and persistence at appropriate layers. For async mutations, handle pending states, duplicate submissions, retry, rollback and concurrent updates where relevant. Never represent a mocked action as real success.
3. Support accessible labels, keyboard/touch navigation, focus restoration, responsive/native layout and reduced-motion behavior. Reuse existing patterns for feedback and analytics if already present.
4. Preserve adjacent user journeys and public contracts. Limit dependency updates to necessary changes and add any required notices.
5. Keep code maintainable; add focused docs or examples only for decisions that will be reused.

## Phase 4 — Test and ship within scope
1. Run applicable build, lint, typecheck, unit/integration and end-to-end tests. Add coverage for new behavior and meaningful failure paths where test infrastructure permits.
2. Verify the feature from its entry point through completion and recovery with relevant roles and data. Test adjacent flows that share changed components or contracts.
3. Inspect rendered UI at appropriate sizes/device configurations, keyboard/focus, empty/loading/error states and motion. Check performance if adding complex rendering.
4. Fix significant defects and re-run checks. Document any unavailable integration, blocked service, missing credentials or tests not run.
5. Update existing product/feature documentation and design tokens only where needed. Do not automatically deploy or merge outside the user's authorized workflow.

## Outputs and acceptance
- Working feature integrated with the product, focused changes, tests/results and concise resource rationale.
- Acceptance criteria satisfied or clearly documented blockers; no scope-creep redesign and no accidental regression.
- If requested only to plan the feature, provide the feature contract, resource shortlist, implementation plan and verification checklist without implementing.
