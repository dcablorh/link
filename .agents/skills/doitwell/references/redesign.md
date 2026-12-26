# Redesign — improve an existing product or screen family


**Required shared execution gate:** Read [Design execution](design-execution.md) now. Complete its product/market research, visual reference exploration (browser when needed), page-by-page plan, copy/asset/motion direction and evidence gates A–C before substantive UI changes. Use its route checklist during implementation and evidence-driven QA loop before completion. A supplied DESIGN.md guides the direction but does not replace research.

If DESIGN.md is absent, research and synthesize a project-specific canonical design system before substantial page edits; if present, preserve or intentionally extend it within scope. Use section 5a's component/state checklist to verify every relevant shared interaction and feedback treatment.

## Objective and boundaries
Improve visual identity, clarity, usability and consistency without losing working functionality. Use when requested to redesign, refresh or transform an existing product. Scope changes to identified screens or journeys unless the user explicitly requests broader rework. Do not treat redesign as permission to rewrite backend architecture, remove features, migrate data, or deploy.

## Phase 1 — Inventory and baseline
1. Inspect project instructions, DESIGN.md, current routes/screens, component tree, tokens, data bindings, shared navigation and accessible environments. Identify which flows are working and which are already broken.
2. Build a before-state inventory: affected screens, core actions, roles, states, API contracts, navigation entry points, integration dependencies and any existing tests.
3. Capture before screenshots or representative rendered views at relevant sizes when possible. Record observed usability issues and objective performance or accessibility baseline when tools permit; distinguish observations from assumptions.
4. Establish the redesign scope and preservation contract: behavior, data, platform compatibility, brand elements to retain, allowed layout changes and non-goals. Do not delete unrelated working functionality.
5. Translate broad feedback ("too crowded", "looks AI-generated") into observable problems, such as redundant copy, mismatched components, unclear hierarchy or excessive effects.

**Gate:** Know what will change, what must not regress, and how to compare before and after.

## Phase 2 — Research and design direction
1. Consult the master catalog for targeted problems. Study comparable interaction patterns and visual hierarchy from several relevant references. Use original design principles rather than copying another proprietary product.
2. Identify candidate typography, palette, spacing, navigation structure, motion and component treatments. Prefer the project's existing licensed assets when suitable.
3. Define a coherent direction and a component/token migration map. Preserve brand identity unless change is requested; update DESIGN.md or an equivalent source of truth rather than introducing competing systems.
4. Evaluate migration cost, framework compatibility and dependencies; prefer adapting existing components over introducing a second UI framework. For consequential changes to navigation, product semantics or requirements, get clarification.

**Gate:** Design decisions are tied to observed problems and retain business-critical behavior.

## Phase 3 — Incremental implementation
1. Change shared foundations and components intentionally; avoid global styling side effects in unaffected screens. Where practical, introduce shared tokens, migrate a representative screen, then extend to related surfaces.
2. Preserve route parameters, data queries/mutations, validation, loading/error handling, accessibility, keyboard/touch interactions and permission checks. Keep real data and real actions working.
3. Refine navigation, spacing, type, imagery, hierarchy and copy. Remove unnecessary decoration and duplicated labels while keeping required instructions and state feedback.
4. Improve interaction and motion only where they clarify behavior, feedback or continuity. Check reduced motion and do not sacrifice usability for a visual effect.
5. For large changes, organize reversible milestones and update affected component tests/fixtures. Do not destroy data or replace unrelated backend code.

## Phase 4 — Before/after review and regression
1. Revisit the before-state inventory. Verify every in-scope critical action and state still works; run existing relevant tests and targeted regressions.
2. Compare rendered screenshots at equivalent sizes and states, checking hierarchy, readability, visual consistency, responsive behavior, keyboard/focus, contrast and performance.
3. Identify regressions caused by the new design separately from pre-existing defects. Fix changes that break agreed behavior; report pre-existing issues rather than disguising them.
4. Review against user feedback and DESIGN.md; fix significant issues before delivery. If a visual or functional test was impossible, say precisely why.
5. Document migrated components/tokens and any unresolved risks. Report actual results without claiming conversion or business metrics improved without measurement.

## Outputs and acceptance
- Updated original interface, updated design decisions, concise before/after summary and regression evidence.
- Preserve the agreed behavior and existing data contracts. Claims about usability or performance must be supported by observed tests or clearly marked hypotheses.
- If user requests only a redesign proposal, deliver direction, affected flows and plan without modifying implementation.
