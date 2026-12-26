# Greenfield — create a new product or standalone experience


**Required shared execution gate:** Read [Design execution](design-execution.md) now. Complete its product/market research, visual reference exploration (browser when needed), page-by-page plan, copy/asset/motion direction and evidence gates A–C before substantive UI changes. Use its route checklist during implementation and evidence-driven QA loop before completion. A supplied DESIGN.md guides the direction but does not replace research.

If DESIGN.md is absent, create the original project-specific canonical file and implement its tokens/components as mandated by design-execution.md section 5a. Complete the applicable component/state checklist before delivery.

## Objective and boundaries
Turn a product brief into an original, coherent, working experience. Use this mode for a new product, app, site or independently new frontend. Respect the requested scope: a landing page does not require inventing an entire backend; a functional app needs real data/state and relevant service integration. Design a prototype only when requested or when a dependency is unavailable, and label prototype/stub behavior.

## Phase 1 — Product definition
1. Identify the audience, problem, value proposition, platform, primary job-to-be-done, business constraints, and success criteria. Inspect supplied requirements and assets before asking questions.
2. Distinguish must-have journeys, later scope, and explicit exclusions. Identify actors, roles, permissions, data sensitivity, offline needs and device/environment constraints.
3. Resolve blocking choices such as incompatible platforms or unavailable APIs; make reasonable reversible assumptions for nonblocking decisions and record them. Do not assume permission for real payments, deployment, paid tools, or access to credentials.
4. Create or update a concise product brief and acceptance criteria if the project is substantial. For small tasks, keep equivalent notes in the task plan.

**Gate:** Define who it is for, the main task, what "working" means, and which unknowns block it.

## Phase 2 — Research and art direction
1. Search MASTER_SKILLS.md by industry, target platform and user journey. Choose a small set of relevant references (e.g. Mobbin/AppShot for native flows, Refero/Kage for web, Hallmark/Taste for direction).
2. Inspect source documentation and actual visual references when accessible; extract transferable patterns rather than copying proprietary screens. Include product-specific content and assets, not generic stock imagery or decorative filler.
3. Develop an original visual direction: hierarchy, typography, color roles, forms, imagery, layout density, brand personality, interaction style and motion. Compare meaningful alternatives for major art direction choices only if useful.
4. Verify the selected resources and dependencies using the common selection checks in SKILL.md. Prefer native/platform-compatible choices and one consistent icon system.
5. Decide the required design foundation and document it in DESIGN.md (or the existing equivalent): tokens, component anatomy, interaction states, breakpoints or device rules, imagery, motion and reduced-motion behavior.

**Gate:** A coherent direction is tied to the user's product, not to a single copied reference. Verify contrast, content readability and practical constraints before implementation.

## Phase 3 — Information architecture and experience
1. Map the primary happy paths and recovery paths, user roles, navigation/entry points, screens, actions, data dependencies and states. Prioritize task completion over decorative effects.
2. Plan realistic content and labels, responsive or native layout behavior, keyboard/focus and touch navigation. Account for loading, empty, error, disabled, validation, success and interrupted states as applicable.
3. Define frontend architecture, shared components and data contracts. Use an existing or user-selected stack when available; otherwise choose the minimal suitable stack and explain tradeoffs. Keep an actual backend/API integration distinct from mock fixtures.
4. Plan milestone order: foundations, critical vertical slice, remaining journeys, then motion and polish. Avoid implementing speculative features beyond the brief.

**Gate:** Identify a testable end-to-end critical path and its acceptance criteria before building secondary screens.

## Phase 4 — Build in vertical slices
1. Scaffold only the missing foundations with working local build/run instructions. Implement tokenized styles and reusable UI primitives; use licensed resources with matching platform and dependency versions.
2. Implement the critical flow first, including data persistence/API wiring, form validation, error handling and permission boundaries when required by the task. Keep secrets out of clients and source control. Use safe sandbox/test data.
3. Build remaining journeys by reusing established primitives. Write meaningful copy, useful imagery, appropriate empty states, and purposeful interaction feedback. Do not add decorative numbers, redundant headings or artificial badges.
4. Add motion after basic behavior works. Verify that transitions respect reduced motion, navigation and device performance.
5. Update durable product/design documentation and brief setup steps as decisions stabilize; do not generate bulky unused documents for small projects.

## Phase 5 — Verify and release readiness
1. Run appropriate build, lint, typecheck and targeted tests. Exercise the critical path from start to completion, invalid inputs, empty/error states, retry and permissions. Test on relevant viewport sizes/device configurations.
2. Inspect rendered screenshots or simulator views for visual hierarchy, clipping, contrast, alignment, touch targets, focus, typography and content quality. Review responsiveness and motion performance.
3. Critique against the original brief and the design system; fix critical and high-impact issues and retest. Check no fake controls, dead ends or fabricated success.
4. Document actual results and unresolved dependencies, including any mocked path, test not run, unsupported device or deployment not authorized. Produce launch graphics/demo only if included in scope.

## Outputs and acceptance
- Working deliverable or explicitly scoped prototype, setup instructions, design direction/tokens, acceptance criteria and testing evidence.
- For a substantial product, prefer concise PRODUCT.md, DESIGN.md, user-flow notes, resource decisions and QA notes if equivalent files do not already exist.
- Completion requires primary requested journeys implemented and checked, or a clear blocker report. Do not claim production readiness from appearance alone.
