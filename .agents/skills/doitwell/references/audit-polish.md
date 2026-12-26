# Audit and polish — find defects, prioritize, refine and verify


**Shared execution gate:** Use the baseline and evidence-driven QA portions of [Design execution](design-execution.md). Inspect actual rendered screens and interactions using adequate evidence; use a browser/simulator when live evidence is needed; use targeted research only where relevant. Audit-only remains read-only.

## Objective and boundaries
Evaluate an existing product against concrete user needs and quality criteria. An audit-only request is read-only: inspect and report without code edits. A polish/fix request includes targeted remediations within scope. A request to substantially change concept or visual identity belongs to redesign mode. Do not run risky tests against live services or make unrelated changes.

## Phase 1 — Establish scope and evidence
1. Identify target screens, core tasks, devices, roles, environment, relevant product brief and DESIGN.md. Use authorized local/staging/test data when possible; avoid revealing private data or using live financial or destructive actions.
2. Inspect source, shared components, tests and actual rendered product when accessible. Capture representative states and viewport/device evidence. If no render is accessible, mark conclusions as code-only or screenshot-only.
3. Derive a task-based test matrix (e.g. signup, submit form, filter, confirm/cancel, retry). Record exact reproduction steps, expected versus observed behavior, and affected users or conditions.
4. Establish measurable baseline where feasible: meaningful functionality outcomes, visual defects, accessibility problems, load/performance measurements using existing tools. Do not invent metrics or scores.

## Phase 2 — Assess systematically
1. Functional correctness: links/buttons wired to actual actions, validation, authentication/authorization, error recovery, loading/empty/disabled states, cancellation and persistence as applicable.
2. UX clarity: primary action, information hierarchy, understandable copy, navigation, discoverability, cognitive load, consistency, useful feedback and task completion.
3. Visual quality: alignment, spacing, type scale, layout density, coherent palette, icons, imagery, component consistency and absence of unnecessary decorative text or generic AI patterns.
4. Accessibility: names/labels, contrast, semantics, focus order/visibility, keyboard/touch behavior, target sizes, reduced-motion support and other applicable requirements. Automated checks are supporting evidence, not full certification.
5. Responsive/native: narrow/wide screens, orientation, text scaling, touch/keyboard and platform conventions as relevant.
6. Performance: unnecessary dependencies, expensive effects, avoidable rendering, image weight and actual timings where measurement is available. Avoid guessing from appearance.
7. Consult relevant master catalog resources, e.g. Impeccable, Laws of UX, Checklist Design, component libraries, browser testing tools or native motion references, for fixes that address specific observed defects.

## Phase 3 — Prioritize findings
For each finding record: ID, severity, screen/flow, evidence/reproduction, impact, expected behavior, proposed fix and verification plan.

Use severity consistently:
- **Critical:** core action cannot complete, data/security risk, or severe accessibility blocker for primary task.
- **High:** important flow substantially impaired or frequent serious errors.
- **Medium:** usability, visual consistency or interaction problem with a viable workaround.
- **Low:** cosmetic, minor friction or optional refinement.

Separate confirmed defects from hypotheses and pre-existing issues. Prioritize task blockers and regressions over cosmetic polish. Combine repeated issues into root-cause changes rather than duplicating findings.

**Gate:** Evidence supports the prioritized list; if audit-only, deliver it now without altering code.

## Phase 4 — Remediate (only when within scope)
1. Fix critical/high-impact confirmed issues first; choose minimal changes that respect existing identity and architecture.
2. Improve copy, layout, token consistency, visual feedback and interaction details; use resources selectively. Do not introduce a new styling stack to solve a local issue.
3. Patch root causes in shared components where safe; add or update relevant regression tests.
4. Check affected screens and adjacent flows after each meaningful change. Do not claim an issue fixed before verification.

## Phase 5 — Re-test and report
1. Repeat the same tasks, viewport states and relevant measurements used in baseline. Run appropriate build/lint/typecheck and tests.
2. Review before/after evidence where available. Verify no new functional, responsive or accessibility regressions. Compare measured values only when comparable.
3. Report each finding's status: open, fixed and verified, fixed but unverified, deferred or blocked. Include actual test results and precise limits of inspection.
4. Deliver prioritized next steps and identify broader redesign/feature work separately if it exceeds the audit scope.

## Outputs and acceptance
- Audit-only: prioritized findings with evidence, actionable fixes, and verification plan.
- Polish: targeted fixes, regression results, before/after evidence when available, unresolved issues and limitations.
- Do not claim the product is production-ready, accessible, or fully tested solely from partial coverage.
