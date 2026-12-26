# Master Skills Library

## Design & Frontend Development

### 001 — Cinematic Scroll Websites

- **Author:** MotionSites
- **Repository:** https://github.com/Motionsites-AI/cinematic-scroll
- **Skill instructions:** https://github.com/Motionsites-AI/cinematic-scroll/tree/main/plugins/cinematic-scroll-websites/skills/cinematic-scroll-websites
- **Original link:** https://t.co/Djh62uJyTV
- **License:** MIT
- **Compatibility:** Claude Code, Codex, Cursor and other coding agents.
- **Description:** Guides coding agents in creating cinematic, scroll-driven websites with reversible animations and coordinated visual storytelling.
- **Capabilities:** Ten reference designs and build prompts; scroll-controlled scenes; custom branding, typography and imagery; desktop and mobile checks; coded scenes as a fallback for video assets.
- **Use cases:** Product launches, premium landing pages, interactive portfolios, product demonstrations and brand storytelling.
- **Requirements:** Image/video generation tools or supplied clips for film-based scenes; coded alternatives are available.
- **Usage in Codex or Cursor:** Clone the repository, read `plugins/cinematic-scroll-websites/skills/cinematic-scroll-websites/SKILL.md`, and ask the agent to build a cinematic scroll website for your business.
- **Verification:** Repository README inspected; installation and execution not tested.

### 002 — Illustrated Motion Apps
- **Repository:** https://github.com/cscoderr/skills
- **Skill folder:** https://github.com/cscoderr/skills/tree/main/plugins/illustrated-motion-apps/skills/illustrated-motion-apps
- **Author:** cscoderr (Tomiwa Idowu)
- **License:** MIT
- **Description:** Flutter-first agent workflow for illustrated, gesture-driven screens and spring animations, with frame-by-frame comparison against reference recordings.
- **Use cases:** Animated onboarding, interactive characters, gesture feedback, recreating reference interactions, diagnosing stiff motion.
- **Usage:** In Claude Code run `/plugin marketplace add cscoderr/skills` then `/plugin install illustrated-motion-apps@cscoderr`. Other agents can copy the skill folder into their skills directory.
- **Requirements:** Flutter for starter; macOS, ffmpeg, Python with NumPy/OpenCV for supplied video analysis scripts; Xcode for iOS simulator capture. Design principles also apply to other frameworks.
- **Verification:** README inspected; early version; not executed.

## Animated Icon Libraries (agent resources, not standalone skills)

### 003 — Lucide Animated
- **Repository:** https://github.com/pqoqubbw/icons
- **Gallery:** https://lucide-animated.com/
- **Description:** Animated Lucide-style outline components for React and Motion.
- **Usage:** Select individual icons from the gallery and use its shadcn installation or component source. Useful for dashboard navigation and action feedback.
- **License:** MIT; site demos and tutorials have separate redistribution restrictions.

### 004 — Its Hover
- **Repository:** https://github.com/itshover/itshover
- **Gallery:** https://www.itshover.com/icons
- **Description:** Editable React/Motion icons with interaction and imperative animation controls.
- **Usage:** `npx shadcn@latest add https://itshover.com/r/[icon-name].json` or install motion and copy components. Useful for fintech, social and action controls.
- **License:** Apache 2.0 according to repository license section; README also says MIT. Verify pinned license before redistribution. Icon count varies by snapshot.

### 005 — AnimateIcons
- **Repository:** https://github.com/Avijit07x/animateicons
- **Gallery:** https://animateicons.in/
- **Description:** Around 1,500 animated SVG icons in the newer README, with Lucide and Hugeicons families and adjustable motion. React, Vue, Angular and vanilla integrations; MCP and CLI support.
- **Usage:** `pnpm add @animateicons/react` or `npx animateicons add bell-ring`. Check framework-specific docs. Useful for general web UI and financial dashboards.
- **License:** MIT as supplied in directory; check third-party notices before redistribution.

### 006 — Heroicons Animated
- **Repository:** https://github.com/Aniket-508/heroicons-animated
- **Gallery:** https://www.heroicons-animated.com/
- **Description:** Animated Heroicons with web framework packages; supplied directory also lists native mobile integrations including Jetpack Compose, SwiftUI, Flutter and React Native.
- **Usage:** Select the framework package from repository documentation; verify native package availability before choosing it for Android or iOS.
- **License:** MIT.

### 007 — Moving Icons
- **Repository:** https://github.com/jis3r/icons
- **Gallery:** https://movingicons.dev/
- **Description:** 500+ customizable animated Lucide-style icons native to Svelte 5, without additional dependencies.
- **Usage:** `npm i @jis3r/icons` or use the shadcn-svelte registry. Useful for SvelteKit interfaces.
- **License:** MIT.

### 008 — Meteocons
- **Repository:** https://github.com/basmilius/meteocons
- **Gallery:** https://meteocons.com/
- **Description:** 475+ weather icons in fill, flat, line and monochrome styles, with animated SVG, static SVG and Lottie formats.
- **Usage:** `npm install @meteocons/svg` or `npm install @meteocons/lottie`. Useful for weather, travel and location widgets.
- **License:** MIT.

### 009 — Material Line Icons (Line MD)
- **Repository:** https://github.com/cyberalien/line-md
- **Gallery:** https://icon-sets.iconify.design/line-md/
- **Description:** Material-style icons with JavaScript-free SVG or CSS motion, static variants and 120 FPS SVG frame sequences.
- **Usage:** Copy SVG from gallery or select repository format. Useful for loading, confirmation and demo animation; respect reduced-motion preferences.
- **License:** MIT.

### 010 — React UseAnimations
- **Repository:** https://github.com/useAnimations/react-useanimations
- **Gallery:** https://useanimations.com/
- **Description:** 300 animated React icons with hover, click, toggle, replay and loop interactions; supports custom Lottie data within player limitations and reduced motion.
- **Usage:** Install react-useanimations or `npx shadcn@latest add https://useanimations.com/r/checkmark.json`. Useful for menus, progress and action feedback.
- **License:** MIT.

## Selection guide
- Cinematic landing pages: Cinematic Scroll Websites.
- Illustrated onboarding and gesture choreography: Illustrated Motion Apps.
- General web interfaces (Sencheq, Pictora, Songsim Pay): AnimateIcons; subtle dashboards: Lucide Animated.
- Native mobile (Seeq, Cursor): investigate Heroicons Animated native packages before adopting.
- Svelte: Moving Icons. Weather: Meteocons. Lightweight motion: Line MD.
- Choose one consistent icon family per product; support reduced motion and accessible control labels.

## Verification notes
All nine new repository pages were located and reviewed through public GitHub results on 2026-12-25. No packages or skills were installed or executed. Some counts differ across indexed README versions; native platform claims and third-party licenses require checking the selected release. The icon libraries are categorized separately from agent instruction skills.

## Pending verification

- **Source:** https://t.co/DoLOPOKPtl
- **Skill name, description and usage:** Unknown; shortened link could not be resolved.
- **Status:** Pending verification; original destination required.

## Design websites, tools and resources

### 011 — Gradient Lab
- **Link:** https://backgrounds.supply/gradient-lab
- **Category:** Background generation / motion design.
- **Description:** Browser-based animated shader and gradient editor with adjustable colors and motion; exports stills, video and embeds.
- **Use:** Website heroes, app backgrounds, product videos and social graphics. Free tier; higher-resolution exports may require Pro.

### 012 — Isocons
- **Link:** https://isocons.app
- **Category:** Isometric SVG icons.
- **Description:** Icon gallery with perspective, fill, edge and stroke controls.
- **Use:** Technical illustrations, feature cards and isometric interface graphics. Check asset license before redistribution.

### 013 — Backgrounds Supply Freebies
- **Link:** https://backgrounds.supply/freebies
- **Main website:** https://backgrounds.supply/ — backgrounds, gradient/texture generators and other creative utilities.
- **Category:** Free visual assets.
- **Description:** Downloadable sample backgrounds and gradients from the larger collection.
- **Use:** Presentations, website backgrounds and marketing graphics. Personal and commercial use permitted under provider terms; no standalone redistribution.

### 014 — Jitter
- **Link:** https://jitter.video
- **Category:** Motion graphics / video.
- **Description:** Online motion design editor with animation templates.
- **Use:** Animated typography, product launches, promotional reels and interface motion. Free entry tier; check export limits.

### 015 — Shotbase
- **Link:** https://shotbase.com
- **Category:** Screen capture / product demos.
- **Description:** macOS capture and editing tool with automatic zoom, 3D perspective, annotations and local AI organization.
- **Use:** Product walkthroughs, screenshots and polished recordings. macOS required; trial available.

### 016 — Fontshare
- **Link:** https://fontshare.com
- **Category:** Typography.
- **Description:** Free font library for design and web typography.
- **Use:** Brand identities, landing pages and app design systems. Check the selected font license; detailed site content requires JavaScript.

### 017 — 60fps
- **Link:** https://60fps.design
- **Category:** UI motion inspiration.
- **Description:** Gallery of real app interactions, transitions, motion references, storyboards and snippets; lists an MCP integration.
- **Use:** Research onboarding, loading states, gestures and microinteractions before implementation.

### 018 — One Design
- **Link:** https://one.design
- **Category:** Browser design utilities.
- **Description:** Collection of tools for bento grids, app store screenshots, device frames, social graphics, image conversion and more.
- **Use:** Prepare launch assets, store listings, mockups, icons and marketing visuals.

**Verification (2026-12-25):** Public website pages or provider documentation reviewed for these eight resources. Fontshare returned a JavaScript shell with its title; detailed features and licenses were not independently inspected. No tools were execution-tested. These are websites/resources, not installable agent skills. Directory total: 18 documented resources and one unresolved link.

## Resolved source posts

- **Source:** https://x.com/maxinspo/status/2136424710351020410
- **Status:** Screenshot supplied by user; 14 repository matches catalogued in entries 026–039. Direct post access remains unavailable; truncated URLs were inferred and matched with public GitHub pages.

## Design prompts, inspiration galleries and 3D assets

### 019 — Recordmee
- **Link:** https://recordmee.com/
- **Category:** AI-assisted web design / reference code and prompts.
- **Description:** Website design catalogue offering Next.js and Tailwind CSS code, prompts and DESIGN.md files for agents including Claude, Cursor, Windsurf and Codex.
- **Use:** Explore visual directions by industry and brief agents to develop original interfaces. Check subscription terms and asset usage rights.
- **Status:** Official website reviewed.

### 020 — Recordmee Design
- **Link:** https://design.recordmee.com/
- **Category:** Website design inspiration.
- **Description:** Design reference website according to the supplied list.
- **Use:** Collect layout, typography, color and composition references.
- **Status:** Direct site could not be retrieved; exact features unverified.

### 021 — Recordmee 3D
- **Link:** https://3d.recordmee.com/
- **Category:** 3D web design inspiration.
- **Description:** 3D website reference gallery according to the supplied list. Main Recordmee site also lists a 3D category.
- **Use:** Research spatial layouts, 3D hero sections and motion concepts.
- **Status:** Direct site could not be retrieved; exact features unverified. The alternate address https://3d.site.recordmee.com/ appeared in social posts but was also inaccessible on recheck.

### 022 — Navbar Gallery
- **Link:** https://navbar.gallery/
- **Category:** Navigation design inspiration.
- **Description:** Curated examples of desktop and mobile navigation from live websites, filterable by style and type.
- **Use:** Plan responsive navigation systems, dropdowns, mega menus and sidebars.
- **Status:** Official website reviewed.

### 023 — Footer Design
- **Link:** https://footer.design/
- **Category:** Website footer inspiration.
- **Description:** Curated footer examples, organized by grid, typography, illustration, animation and other characteristics.
- **Use:** Research original website footers, link organization and brand treatments.
- **Status:** Official website reviewed.

### 024 — 3dicons
- **Link:** https://3dicons.co/
- **Category:** 3D design assets / icons.
- **Description:** Rendered 3D icons with open-source, free and premium offerings; online editor supports customization of colors and angles.
- **Use:** App onboarding, feature illustrations, fintech visuals, empty states and landing pages. Check individual asset and premium licensing.
- **Status:** Official website reviewed.

### 025 — Inspora
- **Link:** https://inspora.design/
- **Category:** UI/UX and visual inspiration.
- **Description:** Curated archive of creative work shared on X, including UI, motion, websites and branding.
- **Use:** Build moodboards and research microinteractions and visual treatments for Sencheq, Seeq, Cursor and Pictora.
- **Status:** Corroborated via third-party resource listing (https://creatorstoolbox.com/products/inspora); official site not directly accessible.

**Previous update:** 25 categorized resources (including two provisionally described websites). All seven new links saved. No paid downloads, installations or interactive testing performed.

## UI motion, animation engines and programmatic video

**Source:** Max (@maxinspo), "Make your UI move" post: https://x.com/maxinspo/status/2136424710351020410. All 14 lines recovered from the user-provided screenshot and matched to public GitHub repositories. Truncated links are inferred from their visible owner/path prefixes and matching projects; direct access to the original post remains unavailable. No code installed or execution-tested.

### 026 — affectUI
- **Repository:** https://github.com/flohoeller/affectui
- **Website:** https://affectui.com/ (working official www address: https://www.affectui.com/)
- **Documentation:** https://www.affectui.com/docs/introduction
- **Category:** React components for AI-agent interfaces.
- **Description:** Animated UI components for agent trees, execution traces, tool calls, handoffs, approvals and standard application interactions.
- **Usage:** Select a component from the website and follow its shadcn or MCP installation instructions.
- **Best for:** Cursor, Ticha and other agent-centric interfaces; activity timelines and approval flows.
- **Updated verification:** Official www site now accessible. It advertises 330+ items, including agent-specific components, screens, blocks, illustrations and motion; 75 free MIT items, with remaining content paid. Inventory varies as releases are added.

### 027 — Konva
- **Repository:** https://github.com/konvajs/konva
- **Website:** https://konvajs.org/
- **Category:** Interactive HTML canvas graphics.
- **Description:** JavaScript scene graph for drawing, drag-and-drop, transforms, event handling, animations and graphics export.
- **Usage:** Install konva via npm; use React integration where needed.
- **Best for:** Ticha's interactive whiteboard, image editors, diagram builders and custom canvases.

### 028 — Remotion Agent Skills
- **Repository:** https://github.com/remotion-dev/skills
- **Website:** https://www.remotion.dev/
- **Category:** Agent instruction skills / programmatic video.
- **Description:** Official skills for agents writing and working with Remotion video compositions, animations and rendering workflows.
- **Usage:** In a Remotion project run `npx remotion skills add`; alternatively `npx skills add remotion-dev/skills`. Check Remotion's software licensing for intended deployment.
- **Best for:** Product launch videos, automated explainers and demo videos for Sencheq, Seeq and Songsim Pay.

### 029 — Ola
- **Repository:** https://github.com/franciscop/ola
- **Category:** Numeric interpolation / UI motion.
- **Description:** JavaScript library for smoothing changing numerical values, including values whose targets change during animation.
- **Usage:** Install the ola package and interpolate changing values before applying them to the UI.
- **Best for:** Smooth cursor following, counters, live metrics and responsive visual transitions.

### 030 — Manim Community
- **Repository:** https://github.com/ManimCommunity/manim
- **Website:** https://www.manim.community/
- **Category:** Python-based educational animations.
- **Description:** Programmatic scene animation engine for visual explanations of mathematical and scientific concepts.
- **Usage:** Follow the installation guide for Python and rendering dependencies; define and render scenes.
- **Best for:** Ticha educational explainers, animated diagrams and mathematical demonstrations.

### 031 — Motion (formerly Framer Motion)
- **Repository:** https://github.com/motiondivision/motion
- **Website:** https://motion.dev/
- **Category:** React, JavaScript and Vue UI animation.
- **Description:** Animation engine supporting springs, gestures, layout changes, timelines and scroll-linked effects.
- **Usage:** `npm install motion`; import React animation components from `motion/react`. Vue uses motion-v. The repository also describes an agent skill installer (`npx motion-ai`) and docs MCP at https://mcp.motion.dev.
- **Best for:** App transitions, interactive cards, onboarding and premium landing pages.

### 032 — LUME
- **Repository:** https://github.com/lume/lume
- **Website:** https://lume.io/
- **Category:** 3D web interfaces.
- **Description:** GPU-powered 3D HTML elements for creating spatial scenes in web applications.
- **Usage:** Follow the official installation and custom-elements guides; compose 3D scenes with HTML-like elements.
- **Best for:** Immersive heroes, 3D product illustrations and spatial interfaces.

### 033 — gifenc
- **Repository:** https://github.com/mattdesl/gifenc
- **Category:** GIF encoding.
- **Description:** JavaScript library for encoding animated GIF frames efficiently.
- **Usage:** Install gifenc; quantize frame colors, encode frames and export the resulting GIF bytes.
- **Best for:** Shareable animation previews, product demos and exporting generated canvas artwork.

### 034 — Anime.js
- **Repository:** https://github.com/juliangarnier/anime
- **Website:** https://animejs.com/
- **Category:** JavaScript motion and animation.
- **Description:** Lightweight animation engine for CSS, HTML, SVG and JavaScript objects, with sequencing and staggered effects.
- **Usage:** Install animejs and use documented animation APIs; pin a major version and follow its migration guide.
- **Best for:** Animated typography, landing page sequences, SVG motion and microinteractions.

### 035 — TweenJS
- **Repository:** https://github.com/CreateJS/TweenJS
- **Category:** JavaScript tweening.
- **Description:** CreateJS library for interpolating properties with easing and chaining animated steps.
- **Usage:** Follow the CreateJS TweenJS examples; integrate with a renderer as needed. Check compatibility and maintenance before adopting for new projects.
- **Best for:** Canvas animation timelines and existing CreateJS projects.

### 036 — Motion Canvas
- **Repository:** https://github.com/motion-canvas/motion-canvas
- **Website:** https://motioncanvas.io/
- **Category:** Programmatic vector motion / explanatory video.
- **Description:** TypeScript animation system using generators, with a real-time editing preview and voice-over synchronization support.
- **Usage:** Start a project from the official guide; program scenes, timing and transitions and render.
- **Best for:** Product explainers, animated architecture diagrams and synchronized educational videos.

### 037 — Shifty
- **Repository:** https://github.com/jeremyckahn/shifty
- **Docs:** https://jeremyckahn.github.io/shifty/doc/
- **Category:** Lightweight TypeScript tweening.
- **Description:** Renderer-independent tween engine with easing, playback controls and Promise-based animation workflows.
- **Usage:** `npm install shifty`; use tween with a render callback for your DOM or canvas.
- **Best for:** Custom animation engines and fine-grained transitions without a large rendering framework.

### 038 — Lottie Web
- **Repository:** https://github.com/airbnb/lottie-web
- **Docs:** https://airbnb.gitbook.io/lottie/
- **Category:** Vector animation playback.
- **Description:** Browser player for Lottie JSON animations, with SVG, Canvas and HTML renderers and playback controls.
- **Usage:** `npm install lottie-web`; load original or licensed JSON animation assets using loadAnimation. Android and iOS use their respective native Lottie libraries.
- **Best for:** Illustrated onboarding, animated empty states, celebration feedback and progress animations.

### 039 — Two.js
- **Repository:** https://github.com/jonobr1/two.js
- **Website:** https://two.js.org/
- **Category:** 2D graphics and animation.
- **Description:** Consistent drawing API supporting Canvas2D, SVG and WebGL rendering.
- **Usage:** `npm install two.js`; create shapes, groups and animated render loops.
- **Best for:** Interactive illustrations, generative graphics, visualizations and vector animations.

### Selection guide for motion
- Everyday polished React UI: Motion or Anime.js; use one default engine.
- Agent-specific interfaces: affectUI; inspect components before reuse.
- Whiteboards and interactive diagrams: Konva; for general drawn vector graphics consider Two.js.
- Three-dimensional web experiences: LUME.
- Animated video and launch content: Remotion Agent Skills or Motion Canvas; Manim for mathematical explanations.
- Illustrated animation playback: Lottie Web; native Lottie for mobile.
- Custom lightweight numerical motion: Ola or Shifty; TweenJS for existing CreateJS stacks.
- GIF export: gifenc (not an animation design engine).
- Respect reduced-motion preferences and test mobile performance. Confirm license and dependency compatibility before deployment.

**Previous update:** 39 categorized resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). The X-post screenshot has been processed; two earlier Recordmee subdomains still have provisional descriptions.

## AI design, art direction and interface quality skills

**Verification:** All nine shortened source URLs were matched to live public project or skill pages on 2026-12-25. No skills were installed or run. Review instructions, scripts, dependencies and licenses before adopting. Collections count as one numbered directory resource each; their child skills are indexed below.

### 040 — Taste Skill
- **Repository:** https://github.com/Leonxlnx/taste-skill
- **Website:** https://tasteskill.dev/
- **Category:** Frontend art direction and landing-page design.
- **Description:** Helps agents construct distinctive company websites using deliberate composition, design systems, references, licensed imagery, selective motion and browser-based quality checks.
- **Usage:** `npx skills add https://github.com/Leonxlnx/taste-skill --skill design-taste-frontend`. Ask the agent to design or redesign a landing page with original visual direction.
- **Best for:** Product launches and marketing websites; avoid blindly applying a single aesthetic to every brief.

### 041 — Impeccable
- **Repository:** https://github.com/pbakaus/impeccable
- **Category:** Design critique, UI audits and polish.
- **Description:** Design vocabulary plus browser iteration and automated checks that surface generic visual patterns, hierarchy, contrast and other quality problems.
- **Usage:** `npx impeccable install`; reload the coding agent. Use critique or audit workflows to evaluate an implementation; `npx impeccable detect src/` scans code and a URL scan inspects rendered pages.
- **Best for:** A final quality pass and regression checks for web projects.

### 042 — Hallmark
- **Repository:** https://github.com/Nutlope/hallmark
- **Website:** https://usehallmark.com/
- **Category:** Art direction, cohesive themes and anti-generic UI.
- **Description:** Creates visual directions from a theme catalogue, adapts composition to the brief, and performs checks for common AI-generated design patterns. Useful for consistent brand expression, not a replacement for brand research.
- **Usage:** `npx skills add nutlope/hallmark` (project scope). Ask Hallmark for a new design or a redesign; Node and browser tooling are required for some checks.
- **Best for:** Branded landing pages and refreshing visually generic web interfaces.

### 043 — Emil Kowalski's Design Engineering Skills
- **Repository:** https://github.com/emilkowalski/skills
- **Website:** https://aiforui.dev/skills
- **Category:** Motion, interaction design and engineering quality.
- **Description:** Design-engineering guidance for animation decisions, performance, gestures, usability, prototyping and review.
- **Usage:** `npx skills@latest add emilkowalski/skills`; select the appropriate child skill from the collection, then request a targeted animation or quality review.
- **Best for:** Polishing transitions and creating coherent, responsive experiences, including React Native/Expo where applicable.
- **Child skill index (official repository reference list):**
  - emil-design-eng — general design and motion principles.
  - animate — implement animation with appropriate timing, curves and properties.
  - animate-expo — native React Native/Expo gestures and screen transitions.
  - review-animations — critique animation quality.
  - improve-animations — prioritize animation improvements across a codebase.
  - find-animation-opportunities — identify interactions that benefit from motion.
  - remove-animations — remove distracting or unnecessary motion.
  - choreograph — sequence coordinated motion.
  - animation-performance — identify and fix frame-rate issues.
  - animation-vocabulary — communicate desired motion precisely.
  - apple-design — adapt interface and fluid-motion principles to web design.
  - gestures — direct manipulation and interruptible drag/swipe behavior.
  - pick-ui-library — choose suitable established component libraries.
  - ui-research — research interaction patterns before implementing.
  - prototype — compare alternative interface variants.
  - mobile-native — improve mobile web ergonomics and native-like behavior.
  - break-ui — stress-test with edge-case content and states.
  - fix-layout-shift — investigate unexpected movement during load or interaction.
  - interrupt-ui — test animations under mid-flight interaction.
  - learn-taste — capture design feedback in DESIGN.md.
  - ask-emil — route the task to relevant skills.
  - ask-sonner — use and troubleshoot Sonner toast notifications.

### 044 — UI UX Pro Max
- **Repository:** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- **Category:** UX patterns, design systems and frontend implementation guidance.
- **Description:** Design intelligence for layout, type, color, charts, accessibility, responsiveness, interaction and platform-specific interface decisions; includes searchable design resources and design-system workflows.
- **Usage:** Follow the repository's agent-specific installation. For Claude Code: `npx ui-ux-pro-max-cli init --ai claude`; Python 3 is needed for search tooling. Use it to establish or review the product's design system before building.
- **Best for:** Full application design systems, dashboards and mobile or responsive web interface quality.

### 045 — Anthropic Official Agent Skills
- **Repository:** https://github.com/anthropics/skills
- **Skill index:** https://skills.sh/anthropics/skills
- **Category:** Multi-purpose official agent skill collection.
- **Description:** Example skills for creative work, development, enterprise workflows and document creation/editing, each with task-specific instruction files and optional supporting resources.
- **Usage:** `npx skills add anthropics/skills` or select an individual skill. In Claude Code, add the repository as a plugin marketplace and choose example-skills or document-skills. Check individual licenses and tool requirements; do not assume every skill works identically across agents.
- **Child skill index (21 names from the public Skills.sh listing):**
  - frontend-design — original production-quality web interfaces.
  - skill-creator — develop and refine reusable skills.
  - pptx — create and edit presentations.
  - pdf — PDF extraction, generation and editing.
  - docx — Word document creation and editing.
  - webapp-testing — test and inspect browser applications.
  - xlsx — spreadsheet workflows.
  - mcp-builder — design and implement MCP servers.
  - canvas-design — create visual compositions.
  - web-artifacts-builder — build self-contained interactive web artifacts.
  - brand-guidelines — apply supplied brand rules.
  - theme-factory — apply consistent document/artifact themes.
  - doc-coauthoring — collaborate on structured documents.
  - algorithmic-art — create original generative artwork.
  - internal-comms — draft organizational communications.
  - claude-api — guidance for Claude API development.
  - slack-gif-creator — create GIF assets for Slack.
  - template-skill — example template for authoring a skill.
  - discernment-nudge, academy-guide, claude-academy-guide — listed by registry; detailed scope not independently inspected. Consult each skill page.
- **Direct child links:** use the collection index above to open individual skill pages. The collection is counted as one directory entry, not 21.

### 046 — No Slop UI
- **Repository:** https://github.com/LeoStehlik/no-slop-ui
- **Skill:** https://skills.sh/leostehlik/no-slop-ui/no-slop-ui
- **Category:** Practical frontend interface review.
- **Description:** Helps agents build and audit readable, restrained interfaces, emphasizing discoverable actions, useful table layouts, forms, responsive states and existing design-system consistency.
- **Usage:** `npx skills add https://github.com/LeoStehlik/no-slop-ui --skill no-slop-ui`. Ask it to review an actual dashboard or flow, preserving business and accessibility requirements.
- **Best for:** Sencheq enterprise dashboards, Pictora photographer workflows and Songsim Pay business forms.

### 047 — No Slop Design
- **Repository:** https://github.com/agshinrajabov/no-slop-design
- **Category:** Research-led product design and design tokens.
- **Description:** Structured web and mobile design workflow incorporating discovery, lightweight user research, moodboards, visual direction, tokens, accessibility, platform guidance and review.
- **Usage:** Follow the official repository installation instructions; ask the agent to complete discovery, references and design-token planning before implementation. Outputs may include DESIGN.md, asset lists and token starters.
- **Best for:** New products and major redesigns that need a deliberate visual foundation, e.g. Seeq, Ticha and Cursor.

### 048 — Uizze iOS Design
- **Skill:** https://skills.sh/site/uizze.sh/ios-design
- **Source:** https://uizze.sh/
- **Related repo:** https://github.com/uizze/uizze (the iOS skill is distributed separately from the site).
- **Category:** Native iPhone interface design and UX.
- **Description:** Native interaction guidance for hierarchy, navigation, forms, keyboards, dynamic text sizes, device constraints and accessibility across SwiftUI, UIKit and React Native.
- **Usage:** `npx skills add https://uizze.sh --skill ios-design`. The local skill is free; the optional Uizze MCP reference connection requires paid access.
- **Best for:** Noon on iOS and other iPhone interfaces. Use Android-specific patterns for Android products.

### Recommended design-agent sequence
1. Research and establish direction: No Slop Design; use UI UX Pro Max to develop the design system.
2. Marketing website: choose Taste Skill or Hallmark; preserve the project's own brand.
3. Product UI: use No Slop UI for dense dashboards, forms and tables, or the iOS Design skill for iPhone.
4. Interaction: select an appropriate Emil Kowalski skill and a motion library from entries 026–039.
5. Review: use Impeccable to critique the implementation and fix issues; verify actual rendered screenshots, responsive layout and accessibility.
6. Use relevant Anthropic skills for related documents, visual assets, tests or development. Avoid installing every overlapping skill automatically.

**Previous update:** 48 numbered resources plus 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Child skills are indexed inside their collections, not counted as separate numbered resources.

## Interaction, conversion and motion-showcase resources

### 049 — Motion (Motionin.design)
- **Link:** https://motionin.design/
- **Category:** Interactive web sections / animation references.
- **Description:** Free and paid curated interactive sections with detailed motion prompts, organized into hero, portfolio, immersive, product showcase and other categories.
- **Use:** Study scroll-driven interactions and choreography; adapt underlying principles into original landing pages with your coding agent.
- **Status:** Official website reviewed. Check section-specific usage rights.

### 050 — Mobbin
- **Link:** https://mobbin.com/
- **Category:** Real-world mobile and web UI/UX research.
- **Description:** Searchable reference library of shipped screens and flows across real applications and websites. The official homepage reports over 600,000 screens; the exact 621,500+ figure in the supplied list was not independently confirmed.
- **Use:** Study onboarding, checkout, settings, paywalls, empty states and other flows before designing original interfaces for Seeq, Noon, Cursor, Ticha and Sencheq.
- **Agent integration:** Official site advertises MCP connectivity for Pro and Team plans; free browsing has limitations.
- **Status:** Official website reviewed.

### 051 — CTA Gallery
- **Link:** https://cta.gallery/
- **Category:** Call-to-action design inspiration.
- **Description:** Curated examples of buttons, forms, newsletter signup, purchase, subscription, download and other conversion-oriented interface elements.
- **Use:** Explore CTA wording, hierarchy and placement for original landing pages and onboarding. Measure actual conversions through your own testing; gallery inclusion is not proof of conversion performance.
- **Status:** Official website reviewed.

### 052 — Grainient Supply
- **Link:** https://grainient.supply/
- **Shader tool:** https://shader.grainient.supply/
- **Category:** Gradients, animated backgrounds and shaders.
- **Description:** Collection of grainy and smooth gradients, animated gradients and generated visual backgrounds, plus an interactive shader tool.
- **Use:** Create original landing-page heroes, presentation backgrounds, app onboarding and product launch graphics. Check asset license terms and plan limits before use.
- **Status:** Official website reviewed.

### 053 — Reelfolio
- **Link:** https://reelfolio.io/
- **Category:** Animated portfolio and product-showcase videos.
- **Description:** Browser-based tool that turns screenshots, clips and design mockups into polished motion reels with templates, backgrounds, timing controls and multiple output ratios. Also advertises a rendering API.
- **Use:** Prepare app launch teasers, social clips, hackathon showcases and client-facing portfolios for Sencheq, Seeq, Pictora and Songsim Pay. Use original or authorized visual assets and audio.
- **Status:** Official website reviewed; export limits and API access depend on current plans.

**Previous update:** 53 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Child skills are indexed under collections. All five new sites reviewed; no paid tools, downloads or interactive execution tests performed.

## Frontend reference systems, scroll effects and component libraries

### 054 — Scrolltide
- **Link:** https://scrolltide.co/
- **Category:** Scroll-driven motion, 3D websites and frontend prompts.
- **Description:** Curated scroll effects, templates, interactive sections, shaders and animated component prompts for AI-assisted website development.
- **Use:** Study a scene or component, adapt its motion and structure to an original project, and use the prompt with Codex or another coding agent. Some resources require paid access; check the chosen resource's terms.
- **Status:** Official https://www.scrolltide.co/ now directly accessible; current homepage lists 215 templates, not the supplied list's 600+ full-site briefs. Other collections are separate, with changing inventories. Bare-domain open did not succeed. See entries 133–137 for specific catalogs.

### 055 — Refero Styles
- **Link:** https://styles.refero.design/
- **Category:** AI-readable design systems / DESIGN.md reference library.
- **Description:** Over 2,000 design references with documented colors, typography, spacing, components and DESIGN.md guidance suitable for coding agents.
- **Use:** Compare styles, extract general principles relevant to your product, and write your own DESIGN.md rather than reproducing proprietary interfaces. Useful for consistent, original brand systems across projects.
- **Status:** Official website reviewed; count is provider-reported.

### 056 — Landingfolio
- **Link:** https://landingfolio.com/
- **Category:** Landing-page inspiration and component library.
- **Description:** Gallery of landing pages and page sections, with component resources for Tailwind, Webflow and Figma; site also advertises templates, MCP and agent skills.
- **Use:** Research page structures, hero sections, pricing, navigation and conversion flows before designing an original website. Check account and licensing requirements for component or template downloads.
- **Status:** Official website reviewed.

### 057 — React Bits
- **Link:** https://reactbits.dev/
- **Repository:** https://github.com/DavidHDev/react-bits
- **Category:** Animated React and Next.js components.
- **Description:** Customizable source components for text effects, interactions, cards, backgrounds and other animation patterns. Website advertises 240 free components; GitHub README reports 220+, so the count varies across snapshots.
- **Use:** Browse demos, choose JavaScript or TypeScript and CSS or Tailwind, then copy source or use the component CLI. Repository also advertises MCP integration. Review selected license and dependencies.
- **Best for:** Sencheq, Pictora and Songsim Pay web experiences; avoid gratuitous animation and test reduced-motion and mobile performance.
- **Status:** Official website and repository reviewed.

### Cross-references (already catalogued; no duplicate entries)
- Navigation: Navbar Gallery (022) — https://navbar.gallery/
- Button and conversion-section references: CTA Gallery (051) — https://cta.gallery/
- Agent and general React UI: affectUI (026) — https://affectui.com/; repository https://github.com/flohoeller/affectui. Free open-source and Pro components/screens are described in third-party listings; the supplied 150+ count is not verified directly and may refer to Pro. The repository was accessible, while the standalone website could not be directly retrieved.

**Previous update:** 57 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Child skills are indexed inside collections. Four new resources added and three existing entries cross-referenced; no packages installed or execution-tested.

## General-purpose icon libraries and design assets

These are primarily static SVG icon families and resources, distinct from the animated icon libraries catalogued in entries 003–010. Counts are provider-reported snapshots and may change.

### 058 — Wensity Icons
- **Link:** https://ui.wensity.com/icons
- **Category:** React source icon components / free and premium assets.
- **Description:** 1,000 interface icon designs across 29 categories, with outline, duotone and solid variants. The provider lists 50 free icons; the other 950 require Pro.
- **Use:** Copy individual components or use the Wensity CLI (`npx wensity@latest icons add home search`) or MCP integration for agent workflows.
- **License:** Free and Pro icons permitted in commercial end products under Wensity's terms; not open source, and standalone redistribution/public repository distribution as icon assets is restricted.
- **Best for:** Coordinated React UI icon styles, when the usage rights suit the project.

### 059 — Hugeicons
- **Link:** https://hugeicons.com/
- **Repository:** https://github.com/hugeicons/hugeicons
- **Category:** Large multi-style icon library.
- **Description:** Provider advertises 66,000+ icons across free and Pro packs and multiple stroke, solid, bulk and tonal styles.
- **Use:** Select a coherent family and install the appropriate framework package, e.g. React with the core-free-icons package where applicable. See official integration guide.
- **License:** Free core pack and repository code are MIT; Pro packs require separate commercial license and have redistribution restrictions.
- **Best for:** Specialized fintech, commerce and SaaS icons requiring wide coverage.

### 060 — Lucide
- **Link:** https://lucide.dev/
- **Repository:** https://github.com/lucide-icons/lucide
- **Category:** Open-source outline icons.
- **Description:** Consistent, lightweight SVG family with adjustable size, color and stroke width; official site lists 2,212 icons.
- **Use:** For React install `lucide-react`; choose packages suited to other frameworks. Cross-reference Lucide Animated (003) for motion variants.
- **License:** ISC, with notices for Feather-derived icons.
- **Best for:** Default web UI icon family for dashboards, menus, settings and forms.

### 061 — Phosphor Icons
- **Link:** https://phosphoricons.com/
- **Repository:** https://github.com/phosphor-icons/core
- **React package:** https://github.com/phosphor-icons/react
- **Category:** Open-source multi-weight icons.
- **Description:** Coordinated icon family with thin, light, regular, bold, fill and duotone variants.
- **Use:** For React install `@phosphor-icons/react`; choose weights deliberately and use core SVG assets where appropriate.
- **License:** Check MIT license and notices in the chosen package.
- **Best for:** Expressive consumer apps, active/selected states and differentiated visual hierarchies.
- **Status:** Website requires JavaScript; capabilities confirmed through official GitHub repositories.

### 062 — Tabler Icons
- **Link:** https://tabler.io/icons
- **Repository:** https://github.com/tabler/tabler-icons
- **Category:** Open-source outline and filled icons.
- **Description:** 7,056 free SVG icons advertised on the official site, organized into practical categories including finance, charts, development, data and devices.
- **Use:** Copy SVG or install `@tabler/icons-react` for React; customize size, stroke and color.
- **License:** MIT.
- **Best for:** Enterprise fintech, admin panels and technical dashboards with specialized symbols.

### 063 — Nucleo
- **Link:** https://nucleoapp.com/
- **Category:** Premium multi-family icons and icon-management workflow.
- **Description:** Provider advertises 45,000+ SVG icons across several distinct visual families, with a web editor for customization.
- **Use:** Browse and customize icon assets in the web application. Official site also offers an MCP server and agent skills.
- **License:** Commercial product; verify purchase scope and redistribution terms before adopting.
- **Best for:** A cohesive premium design system and marketing materials.

### 064 — Iconoir
- **Link:** https://iconoir.com/
- **Repository:** https://github.com/iconoir-icons/iconoir
- **Category:** Open-source line icon collection.
- **Description:** 1,671 free icons reported by the official site, with SVG, Figma and framework integrations.
- **Use:** Select official React, React Native, Vue, Flutter or other supported integration.
- **License:** MIT.
- **Best for:** Minimal modern interfaces and consistent cross-platform iconography.

### 065 — Heroicons
- **Link:** https://heroicons.com/
- **Repository:** https://github.com/tailwindlabs/heroicons
- **Category:** Open-source SVG icons.
- **Description:** 316 hand-crafted icons with outline and solid size variants from the creators of Tailwind CSS.
- **Use:** Copy SVG or install `@heroicons/react` or `@heroicons/vue`; use the matching size/variant. Cross-reference Heroicons Animated (006) for motion variants.
- **License:** MIT.
- **Best for:** Straightforward Tailwind interfaces, SaaS landing pages and basic navigation.

### Icon selection guide
- Clean and consistent web UI: Lucide or Heroicons.
- More expressive weights: Phosphor; cross-platform minimalist icons: Iconoir.
- Specialized dashboard or fintech coverage: Tabler or Hugeicons.
- Premium multi-style design systems: Nucleo or Wensity, subject to license and budget.
- Prefer one primary icon family per product, use accessible labels, and reserve animated versions for meaningful interaction feedback. For native Android/iOS, verify the selected package supports the actual framework or use licensed SVG/vector assets.

**Previous update:** 65 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. All eight icon websites located; seven provided substantive official page content, while Phosphor was corroborated via GitHub. No packages installed, assets purchased or execution tests performed.

## AI design prompts, reusable UI, illustrations and creative effects

### 066 — SceneAI
- **Link:** https://sceneai.art/
- **Category:** AI design prompt library.
- **Description:** Ready-made prompts for web sections, animated landing pages, gradients and backgrounds.
- **Use:** Study and adapt prompts for an original product website; copy a suitable prompt to a coding agent and adjust brand, accessibility and responsiveness. Full access may be paid.
- **Status:** Official website reviewed. Eight occurrences in supplied list consolidated into a single entry.

### 067 — 21st
- **Link:** https://21st.dev/
- **Category:** AI-assisted design inspiration, React components and design feedback.
- **Description:** Combines reusable UI references and components with an inspiration library, saved design preferences (Taste), side-by-side Canvas iterations and a design feedback workflow.
- **Use:** Brief agents with original design direction, compare variants and select licensed reusable components. Check access tiers and individual component rights.
- **Status:** Official website reviewed.

### 068 — Kitbitz
- **Link:** https://kitbitz.art/
- **Docs:** https://kitbitz.art/docs
- **Category:** Hand-drawn illustration assets.
- **Description:** Over 2,000 human-drawn mix-and-match illustrations for projects, games and maps; SVG and PNG downloads, Figma kits/plugin and MCP integration.
- **Use:** Build playful original onboarding, educational scenes and feature illustrations for Ticha or Seeq.
- **License:** Original illustration assets CC0 1.0 Universal according to official docs; verify separate tool/service terms.
- **Status:** Main site is JavaScript-dependent; official documentation and indexed site reviewed.

### 069 — shadcn/ui
- **Link:** https://ui.shadcn.com/
- **Repository:** https://github.com/shadcn-ui/ui
- **Category:** Accessible UI components and design system foundations.
- **Description:** Composable, customizable source components, blocks, charts and registries, designed to be incorporated into an application's own codebase.
- **Use:** Follow the project-specific setup guide; add components using the shadcn CLI and customize tokens. Example: `npx shadcn@latest add button` in a configured project.
- **Best for:** Sencheq, Pictora and Songsim Pay web dashboards. Verify actual accessibility and preserve project identity.
- **Status:** Official website reviewed.

### 070 — VibePrompt
- **Link:** https://vibeprompts.dev/
- **Category:** UI layout prompts / Tailwind snippets.
- **Description:** Provider lists 286 prompts across 15 categories, including auth, dashboards, onboarding, pricing, navigation and landing-page sections.
- **Use:** Choose a prompt and adapt it to your project's requirements and brand; ask an agent to implement and test the resulting Tailwind UI.
- **Status:** Official website reviewed.

### 071 — Minimal Gallery
- **Link:** https://minimal.gallery/
- **Website gallery:** https://minimal.gallery/websites/ (user-supplied direct collection link; automated inspection encountered a verification page on 2026-12-25).
- **Category:** Curated website inspiration.
- **Description:** Curated web design references across portfolios, startups, SaaS, finance, agencies, ecommerce and other industries, alongside templates and tools.
- **Use:** Research minimal layouts, typography, white space and composition for original product landing pages.
- **Status:** Official website reviewed.

### 072 — Liquid Glass by Sam Asante
- **Link:** https://glass.samasante.com/
- **Repository:** https://github.com/samasante/liquid-glass
- **Category:** Web glass material / React visual effects.
- **Description:** Headless React glass lens with SVG filtering and live DOM visual effects. Repository reports cross-browser support, but certain refraction effects vary by rendering mode/browser.
- **Use:** Install `npm i @samasante/liquid-glass` and import Glass; apply to original UI elements. Test browser performance, readability, focus and contrast before production.
- **License:** MIT according to the repository.
- **Best for:** Bibliotheca and other glass-inspired web interfaces; not a native Android/iOS component and not a copy of Apple's interface.
- **Status:** Official repository and documentation located; main page JavaScript-dependent.

### 073 — mapcn
- **Link:** https://mapcn.dev/
- **Category:** Interactive React map components.
- **Description:** Customizable maps based on MapLibre and Tailwind, compatible with shadcn-style installation; also advertises an agent skill.
- **Use:** `npx shadcn@latest add @mapcn/map`. Configure data sources, providers and attribution; map tile services may have separate costs or terms.
- **Best for:** Location-aware dashboards, map markers, travel flows and geographic data visualizations.
- **Status:** Official website reviewed.

### 074 — Uiverse
- **Link:** https://uiverse.io/
- **Category:** Community-designed UI elements.
- **Description:** Searchable, community-created interface elements with HTML/CSS, Tailwind, React and Figma formats.
- **Use:** Review original components, select useful buttons, toggles, cards and loaders; adapt to project tokens and verify per-element license and accessibility.
- **Status:** Official website reviewed.

### 075 — Gradient Buttons
- **Link:** https://gradientbuttons.colorion.co/
- **Category:** CSS button visual effects.
- **Description:** Gallery of gradient buttons and hover treatments with copyable CSS.
- **Use:** Select a suitable effect, tailor colors to your brand, and test foreground contrast, focus and reduced motion.
- **Status:** Official website reviewed.

### 076 — Aceternity UI
- **Link:** https://ui.aceternity.com/
- **Category:** Animated React/Tailwind UI components and landing page sections.
- **Description:** Provider advertises over 200 components, blocks, pages, templates and microinteractions using React, Tailwind and Motion; MCP installation is also advertised.
- **Use:** Select only relevant reusable elements and customize their source to fit your own brand. Free and paid resources may have different license conditions.
- **Best for:** Original marketing sites, immersive visuals and carefully chosen interaction effects.
- **Status:** Official website reviewed.

### 077 — The Component Gallery
- **Link:** https://component.gallery/
- **Category:** Design system and component-pattern research.
- **Description:** Reference catalogue comparing real design-system implementations. The official page reports 60 component types, 91 design systems and 2,563 examples.
- **Use:** Compare navigation, forms, trees, popovers, pagination and other patterns before building an original design system. References are not automatically reusable code.
- **Best for:** Sencheq and other complex applications.
- **Status:** Official website reviewed.

### 078 — Kinetics (Colorion)
- **Link:** https://kinetics.colorion.co/
- **Category:** CSS and React spring-like motion examples.
- **Description:** Interactive motion gallery with 162 examples, copyable CSS snippets and React examples or AI prompts where available. Includes easing/physics learning and a generator.
- **Use:** Study and adapt microinteractions for saving, toggling, expansion, cards and loading. Use meaningful motion and test interruption and reduced-motion behavior.
- **Status:** Official website reviewed; counts are provider-reported.

### 079 — CSS Text Effects (Colorion)
- **Link:** https://text-effects.colorion.co/
- **Category:** Animated typography and CSS effects.
- **Description:** Gallery of 123 copyable text effects and animations, advertised under MIT.
- **Use:** Add restrained, purposeful text motion or highlight effects to headings or demos. Preserve readability and offer static reduced-motion variants.
- **Status:** Official website reviewed.

### 080 — Circle Loaders
- **Link:** https://circleloaders.dominikakissi.com/
- **Category:** Loading and AI-agent status animations.
- **Description:** 24 monochrome circular animated SVG treatments that require no JavaScript or external dependencies; includes speed and size controls and copyable SVG source.
- **Use:** Choose a loader for thinking, processing or progress states in Cursor, Ticha and other agent products. Provide actual accessible status messages and check reuse terms.
- **Status:** Official website reviewed.

### Already catalogued (no duplicates)
- Anime.js (034): https://animejs.com/
- Refero Styles (055): https://styles.refero.design/
- 3dicons (024): https://3dicons.co/

**Previous update:** 80 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Of 25 supplied lines, 18 were unique, 3 were already present, and 15 are new. No packages installed, paid assets purchased or interactive execution tests performed.

## AI frontend skills, React design systems and resource directories

### 081 — Gemini DemoLab
- **Repository:** https://github.com/google-gemini/demolab
- **Frontend skill:** https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md
- **Category:** Gemini-team agent skills for creative development and research.
- **Description:** Collection of design, visual storytelling and research workflows developed by the Gemini team. The frontend skill addresses art direction, first-screen composition, typography, color, imagery, copy and motion; verify the rendered UI.
- **Usage:** `npx skills add google-gemini/demolab --skill gemini-frontend-design`. Install only relevant skills; repository includes agent-specific alternatives.
- **Child skill index:**
  - gemini-frontend-design — original, polished frontend design and visual QA.
  - nano-banana-parallax — layered 2.5D scroll storytelling using generated transparent assets and image/visual testing tools.
  - deep-research — parallel agent research and source verification, where supported and authorized.
  - research-visuals — turn checked evidence into diagrams, charts and editorial illustrations.
- **License:** Apache 2.0. Maintained by the Gemini team; README notes it is not an officially supported Google product.
- **Status:** High-confidence match to the truncated Google GitHub link; official repository and skill reviewed, original shortened URL not recoverable with certainty.

### 082 — Astryx Design System
- **Link:** https://astryx.atmeta.com/
- **Repository:** https://github.com/meta/astryx
- **Category:** Open-source React design system by Meta.
- **Description:** Themeable, typed React components with precompiled CSS, built with React 19+ and StyleX internally. Supports original product styling, reusable components, design tokens and tooling for agent-assisted development.
- **Usage:** Follow the official setup guide for `@astryxdesign/core` and available themes; assess compatibility with the existing stack. Consumers do not need a StyleX build plugin for standard precompiled CSS usage.
- **Best for:** Enterprise applications and internal tools such as Sencheq, if compatible with their existing framework.
- **Status:** Official website and repository documentation reviewed; currently in beta, so test compatibility and stability before adoption.

### 083 — beUI
- **Link:** https://beui.dev/
- **Pro catalog:** https://pro.beui.dev/
- **Category:** Animated web and React Native UI components.
- **Description:** Provider advertises 247 React components and 100 React Native components, alongside charts, blocks, icons and microinteractions. Web components use Motion/Tailwind and support shadcn-style source installation; mobile components have separate implementation requirements.
- **Usage:** Choose the correct platform-specific component, follow its installation instructions, then adapt tokens and motion. Free and Pro access differ.
- **Best for:** Original React Native/Expo app onboarding and interaction details, plus React web interfaces.
- **Status:** Official website reviewed; counts are provider-reported, packages not execution-tested.
- **Pro addendum:** Official Pro catalog describes 301 blocks, 68 pages/templates and 89 React Native screens, plus illustrations and components. Paid access, shadcn registry, agent skills and MCP advertised. Browse exact item requirements and licensing before buying or installing.

### 084 — Front Atlas
- **Link:** https://frontatlas.com/
- **Category:** Frontend resource discovery and design references.
- **Description:** Searchable, regularly checked directory aggregating frontend resources, UI libraries, design inspiration and agent skills. Official page listed 4,425 total items on 2026-12-25, including 2,015 entries tagged reusable UI components; these are directory entries, not a single React component package.
- **Use:** Search by task or keyword, compare linked design tools, libraries and skills, and verify original sources and licensing before use. English language option is available.
- **Status:** Official website reviewed. Counts are provider-reported and change over time.

### Already catalogued
- VibePrompt (070) — https://vibeprompts.dev/ — 286 UI layout prompts in 15 categories as listed on the official page; these are prompts rather than 286 independently verified installable components.

**Previous update:** 84 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Four new resources added, one existing entry cross-referenced. No packages installed or execution-tested.

## E-commerce creative and email marketing skills

### 085 — AgentChad (Email Design Skill)
- **Link:** https://agentchad.io/
- **Advertised skill access:** https://agentchad.io/pages/unlock
- **Category:** E-commerce email marketing creative / agent workflow.
- **Description:** The creator's public post describes a free Claude skill that plans the email marketing angle, writes copy, creates visual concepts and lays out emails with a human approval step.
- **Use:** Potentially useful for creating original promotional email designs for a business, with human review of brand, factual claims, accessibility and marketing compliance.
- **Status:** Creator's public social post found via an indexed mirror; both the official homepage and unlock page could not be retrieved directly. Skill file, precise name, license, installation, and advertising claims are unverified. No form submission, download or installation performed.

**Previous update:** 85 numbered resources (including AgentChad provisionally described) and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described.


## Interface motion tools and animation resources

### 086 — Animista
- **Website:** https://animista.net/
- **Category:** CSS animation playground and code generator.
- **Description:** Preview ready-made CSS animations, adjust easing, duration and delay, then copy or download the generated styles.
- **Usage:** Choose and customize an animation; give the generated CSS to your coding agent for integration. Generated CSS carries the FreeBSD license; retain required notices.
- **Best for:** Lightweight entrances, exits, hover states and transitions without a JavaScript animation library.
- **Verification:** Official website and license description inspected; not execution-tested.

### 087 — Cubic Bézier
- **Website:** https://cubic-bezier.com/
- **Category:** Motion easing design tool.
- **Description:** Visual editor for creating, previewing and comparing cubic Bézier timing curves.
- **Usage:** Shape the curve, compare it at the desired duration, and copy its CSS cubic-bezier() value into the project's motion tokens.
- **Best for:** Consistent, natural-feeling UI transitions, drawers, menus and button interactions.
- **Verification:** Official website inspected.

### 088 — Theatre.js
- **Website:** https://www.theatrejs.com/
- **Category:** JavaScript animation library and visual timeline editor.
- **Description:** Provides a visual sequencing environment, keyframes, easing presets and graph editing for web animation, HTML/SVG and Three.js scenes.
- **Usage:** Follow the official getting-started guide, animate the scene properties in Studio, and export the animation state for use in the web application.
- **Best for:** Cinematic landing pages, choreographed transitions and detailed 3D product storytelling.
- **Verification:** Official website and HTML/SVG documentation inspected; not installed or tested.

### 089 — Animata
- **Website:** https://animata.design/
- **Documentation:** https://animata.design/docs
- **Category:** Animated React component library.
- **Description:** Open-source copy-in React and Tailwind CSS components for interactions, buttons, cards, text, backgrounds, scroll effects and other UI elements.
- **Usage:** Browse components, copy the source into a compatible project, review any dependencies, and customize styling and behavior.
- **Best for:** Polished microinteractions and animated frontend components.
- **Verification:** Official library and documentation inspected; component execution not tested.

### 090 — Loading.io
- **Website:** https://loading.io/
- **Category:** Loading animation and animated asset generator.
- **Description:** Offers configurable spinners, animated icons, backgrounds, text effects and animation utilities, with formats including SVG, GIF, APNG, Lottie and MP4.
- **Usage:** Select a loader, customize it to match the product, and choose the appropriate export format or CSS library. Check asset-specific licensing and paid options before using.
- **Best for:** Loading screens, async action indicators, progress feedback and lightweight visual assets.
- **Verification:** Official website inspected; no assets downloaded.

### 091 — Spline
- **Website:** https://spline.design/
- **Documentation:** https://docs.spline.design/
- **Category:** Interactive 3D design and animation.
- **Description:** Browser-based 3D design environment for creating scenes with materials, lighting, cameras, keyframes, states and interactive events.
- **Usage:** Build a scene, configure interactions, publish or export it using a supported integration, then test responsiveness and rendering performance.
- **Best for:** Interactive product demos, dimensional illustrations, immersive landing pages and 3D onboarding.
- **Verification:** Official website and documentation inspected; not execution-tested.

### Already catalogued
- Anime.js (034) — https://animejs.com/ — JavaScript animation engine with timeline sequencing, staggering and scroll-driven animation. Official site rechecked; no duplicate entry added.

**Selection notes:** For simple interface transitions, pair Cubic Bézier with Animista or Anime.js. Use Animata for React components, Loading.io for feedback states, Theatre.js for precisely choreographed sequences, and Spline for interactive 3D. Respect reduced-motion preferences and test on low-powered mobile devices.

**Previous update:** 91 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Six new resources added and one existing resource cross-referenced. No tools installed or execution-tested.


## GPU shaders, interactive visual effects and procedural graphics

### 092 — Canvas UI
- **Website:** https://canvasui.dev/
- **Documentation:** https://canvasui.dev/docs
- **Shatter example:** https://canvasui.dev/docs/components/shatter
- **Category:** Interactive HTML canvas effects, WebGL and WebGPU.
- **Description:** A copy-in component collection that applies fluid simulations, refraction, particles and other GPU effects to live HTML while retaining underlying interaction. Available for React, Solid, Preact, Vue, Svelte and vanilla TypeScript.
- **Usage:** Select a component and the target framework/renderer in the docs. For React Shatter, the documented command is `npx shadcn@latest add @canvas-ui/shatter-react`. Inspect the source and test keyboard, pointer and touch interaction.
- **Best for:** Shattering glass cards, interactive pricing sections, particle reveals and experimental landing pages.
- **Compatibility:** The docs say live HTML-in-canvas requires Chrome 157+; Firefox, Safari and Android use fallback behavior for affected effects. Do not rely on the effect for essential content or functionality.
- **Verification:** Official docs and Shatter instructions inspected; demo behavior not runtime-tested.

### 093 — Shaders (Shader Effects)
- **Repository:** https://github.com/shader-effects-inc/shaders
- **Website:** https://shaders.com/
- **Category:** WebGPU effect components and agent-assisted shader design.
- **Description:** Repository describes 200+ GPU effects including lighting, gradients, noise, glass, metal, blur, transitions and pointer trails, composable as layers and masks. Supports React, Vue, Svelte, Solid and plain JavaScript.
- **Usage:** Install with `npm install shaders`; the repository also documents the coding-agent skill via `npx skills add shader-effects-inc/shaders` or `npx shaders skill`. Optional desktop editor and MCP workflow require their own setup and account.
- **Best for:** Animated hero surfaces, cursor effects, premium glass/metal finishes and interactive backgrounds.
- **License and compatibility:** Engine/components are MIT per README; editor has separate free/paid offerings. WebGPU-capable browsers required for effects; provide a static fallback.
- **Verification:** Full GitHub URL resolved and README inspected; nothing installed.

### 094 — Paper Shaders
- **Website:** https://shaders.paper.design/
- **Liquid metal example:** https://shaders.paper.design/liquid-metal
- **Category:** Shader-based image filters, logo animations and backgrounds.
- **Description:** A collection of visual effects including fluted glass, water distortion, halftones, paper textures, liquid metal, animated gradients, noise and glowing borders.
- **Usage:** React documentation provides `npm i @paper-design/shaders-react`; choose an effect, adjust its props and use your own artwork. Liquid Metal accepts a transparent image as a mask for a silhouette.
- **Best for:** Own-brand animated logos, premium onboarding visuals, gradients and stylized photographic effects.
- **Verification:** Official gallery and Liquid Metal API inspected; no effects rendered.

### 095 — vgpu
- **Website:** https://vgpu.sh/
- **Documentation:** https://vgpu.sh/docs
- **Category:** WebGPU rendering framework for coding agents.
- **Description:** Vercel-maintained composable library for creating WGSL shaders and rendered scenes in browsers, headless Node.js and supported serverless runtimes. Offers documentation discovery, examples, a registry and a read-only hosted MCP endpoint.
- **Usage:** Install via `pnpm add vgpu`; use `npx vgpu` and official docs to discover primitives, build a scene and render previews for inspection. Headless rendering requires a compatible runtime and GPU backend.
- **Best for:** Agent-generated shader experiments, generative 3D visuals and visual regression checks.
- **License:** MIT according to official about page (https://vgpu.sh/about).
- **Verification:** Official overview and CLI guidance inspected; headless execution not tested.

### 096 — Distortion Waves
- **Website and documentation:** https://libraries.dev/waves
- **Category:** GPU-powered screen transition library.
- **Description:** A directional distortion wave originating from an interaction point, transitioning between content views. Documented for React, SwiftUI and React Native, with adjustable color, wave physics, timing and edge effects.
- **Usage:** React example installs `npm install distortion-waves`; use the DistortionWave component to reveal a new view after a confirmed action. For a payment experience, trigger the receipt reveal only after confirmed transaction success, and ensure errors have their own UI states.
- **Best for:** Transfer confirmations, receipt reveals, onboarding progression and screen changes in Songsim Pay or Sencheq.
- **Compatibility:** React docs specify WebGL2; crossfade fallback for unsupported browsers and reduced-motion users. SwiftUI kit is listed as MIT; verify terms of the chosen platform package.
- **Verification:** Official documentation and sample receipt flow inspected; not installed or tested.

### 097 — GLSL Studies
- **Repository:** https://github.com/gokayfem/glsl-studies
- **Category:** Procedural GLSL graphics studies and reference shaders.
- **Description:** A collection of GLSL ES 3.00 / WebGL2 experiments with shader code and rendered previews, covering water, terrain, atmospheric lighting, organic surfaces and materials. The repository currently describes 1,000 studies, rather than the 307 cited in the supplied post; number may change.
- **Usage:** Browse the categories and source for relevant techniques, adapt a selected shader to the target renderer and test its performance on the intended device.
- **Best for:** Realistic water and materials, procedural landscapes, 3D backgrounds, experiments and original visual assets.
- **License:** MIT as listed on GitHub; retain required notices.
- **Verification:** Full repository URL resolved and GitHub summary inspected; examples not rendered.

**Selection guidance:** Use Paper Shaders for quick brand effects, Canvas UI or Shaders for interactive website visuals, Distortion Waves for meaningful state transitions, vgpu for agent-built shader pipelines, and GLSL Studies for learning procedural techniques. Keep GPU effects optional, respect reduced-motion settings, and verify usability on lower-powered Android devices.

**Previous update:** 97 numbered resources and 1 unresolved source link (https://t.co/DoLOPOKPtl). Two earlier Recordmee subdomains remain provisionally described. Six new resources added; all six destinations verified through official documentation or repositories. No tools installed or execution-tested.


## Creative inspiration, design archives and visual research (Christmas collection)

#### Branding, advertising and visual storytelling

### 098 — BX Museum
- **Website:** https://bxmuseum.com/
- **Category:** Brand design archive.
- **Description:** Browse brand artifacts, products, packaging and visual identities across industries.
- **Use:** Research visual identity systems, brand experiences and packaging before developing a distinct brand.
- **Status:** Official www.bxmuseum.com page inspected.

### 099 — Museum of Ads
- **Website:** https://themuseumofads.com/
- **Category:** Advertising archive.
- **Description:** Curated advertising campaign references; indexed description mentions films and launches.
- **Use:** Study campaign concepts, product launch storytelling, messaging and art direction.
- **Status:** Official indexed title and secondary description found; page content was not readable.

### 100 — Storyboard Directory
- **Website:** https://storyboard.directory/
- **Category:** Potential storyboard reference.
- **Description:** The supplied link may relate to storyboarding, but the site's actual scope is unknown.
- **Use:** Retain as a bookmark to revisit when planning demo videos and campaigns; confirm contents before relying on it.
- **Status:** Unverified: both root and www addresses inaccessible; no matching indexed result found.

### 101 — OGimage.gallery
- **Website:** https://ogimage.gallery/
- **Category:** Social sharing graphics.
- **Description:** Curated gallery of Open Graph social preview images across apps, finance, portfolios and other categories.
- **Use:** Study composition, copy hierarchy and branding for original share cards and website launch graphics.
- **Status:** Official gallery inspected.

### 102 — Annual Report Archive
- **Website:** https://annualreport.gallery/
- **Category:** Corporate editorial design archive.
- **Description:** Search historical annual-report design by decade, industry, color, cover content or visual style; MCP is advertised.
- **Use:** Research report covers, editorial typography, information hierarchy and financial presentation layouts.
- **Status:** Official site inspected; agent integration not tested.

### 103 — Deck.Gallery
- **Website:** https://deck.gallery/
- **Category:** Presentation design references.
- **Description:** Curated deck and slide examples, searchable by category and industry; MCP advertised.
- **Use:** Study pitch deck, strategy, brand guideline and investor-report presentation approaches for original slides.
- **Status:** Official site inspected; account and MCP not tested.

#### UI, websites and design history

### 104 — Recent
- **Website:** https://recent.design/
- **Category:** Multidisciplinary design inspiration.
- **Description:** Browse recent web, interface, branding, motion, print and illustration work; also features launch videos, app icons, tools and skills.
- **Use:** Collect reference directions before starting frontend builds, campaigns or visual identity work.
- **Status:** Official site inspected.

### 105 — Arche Directory
- **Website:** https://arche.directory/
- **Category:** Web design and app research.
- **Description:** Landing pages, portfolios and web applications, filterable by industry, style, discipline and technology; MCP advertised.
- **Use:** Gather references for fintech, AI and SaaS websites and app flows; use filters to build an original design direction.
- **Status:** Official site inspected; agent integration not tested.

### 106 — Hoverstat.es
- **Website:** https://hoverstat.es/
- **Category:** Experimental web design gallery.
- **Description:** Curated alternative websites with commentary about interactions, motion, layouts and unusual navigation.
- **Use:** Study interaction patterns, creative portfolios and scroll behavior without copying the original interface.
- **Status:** Official gallery inspected.

### 107 — Built by Designers
- **Website:** https://builtbydesigners.com/
- **Category:** Designer-made product directory.
- **Description:** Curated apps, tools, sites and experiments built by designers, with project discovery links.
- **Use:** Discover thoughtful products, study their positioning and find new references for side projects.
- **Status:** Official indexed description reviewed; direct page text unavailable.

### 108 — Deimos
- **Website:** https://deimos.evilrabbit.com/
- **Category:** Design history and profiles.
- **Description:** Design Zeitgeist collection of profiles and articles about influential designers and architects.
- **Use:** Research approaches to typography, industrial design, architecture and graphic design for art direction.
- **Status:** Official site inspected.

#### Creative tools, typefaces and generative graphics

### 109 — UNCUT.wtf
- **Website:** https://uncut.wtf/
- **Category:** Typeface catalogue.
- **Description:** Contemporary sans, serif, monospace and display fonts described as free for commercial use.
- **Use:** Shortlist font families for brand identities, marketing pages and editorial designs; check individual font licenses before shipping.
- **Status:** Official site inspected.

### 110 — Tooooools
- **Website:** https://tooooools.app/
- **Category:** Browser-based image effects.
- **Description:** Upload and stylize images or media with dithering, stippling, gradients, distortion, ASCII, CRT and other effects, then export.
- **Use:** Create original textures, editorial graphics, campaign images and visual assets; use images you own or may edit.
- **Status:** Official site inspected; site states personal and commercial usage permitted.

### 111 — playgrnd
- **Website:** https://playgrnd.tools/
- **Category:** Browser-based creative utilities.
- **Description:** Collection of small, free creative tools; site states processing stays in the browser and nothing is uploaded or stored.
- **Use:** Explore tools for making original experimental graphics and export results; individual tool inventory was not visible in the retrieved page.
- **Status:** Official overview inspected; tools not tested.

### 112 — Book of Shapes
- **Website:** https://bookofshapes.com/
- **Category:** Generative SVG patterns.
- **Description:** Customizable patterns including grids, radial compositions, isometric shapes, noise and organic forms; MCP advertised.
- **Use:** Create original decorative backgrounds, brand textures, presentation graphics and geometric motifs. Check export rights for chosen patterns.
- **Status:** Official site inspected; exports and MCP not tested.

#### Learning, research and collaborative collections

### 113 — Making Software
- **Website:** https://makingsoftware.com/
- **Category:** Illustrated technical learning.
- **Description:** Dan Hollick's reference material explaining hardware and software concepts through diagrams and visual explanations.
- **Use:** Study technical communication for developer documentation, tutorials, educational content and system-design explanations.
- **Status:** Direct site unavailable; supported by secondary descriptions at https://wesort.co.uk/explore/snippets/makingsoftwarecom and https://designtaste.wtf/sites/making-software/.

### 114 — SVG Guide
- **Website:** https://svg.guide/
- **Category:** Interactive SVG animation learning.
- **Description:** Interactive SVG animation course by Nanda Syahrasyad, described in external listings as covering SVG markup and animation.
- **Use:** Learn how to build accessible, scalable animated illustrations and original SVG UI effects; verify current access and pricing.
- **Status:** Direct page unavailable; secondary description at https://www.lapa.ninja/post/svg-guide/.

### 115 — Are.na
- **Website:** https://are.na/
- **Category:** Research and knowledge curation.
- **Description:** Save images, notes, links and files into searchable channels; connect and discover references through a curated network.
- **Use:** Create project-specific research boards, collect visual references and share creative direction with teammates.
- **Status:** Official site inspected.

### 116 — Cosmos
- **Website:** https://cosmos.so/
- **Category:** Visual discovery and moodboards.
- **Description:** Visual inspiration platform with color search, similar-image discovery, collections and collaboration.
- **Use:** Build visual moodboards for brand campaigns, product interfaces and photographic direction; reference images are not automatically licensed for reuse.
- **Status:** Official site inspected.

### Already catalogued
- Mobbin (050) — https://mobbin.com/ — shipped app and web screen references; official site rechecked. No duplicate entry added.

**Research guidance:** Use these websites to study design principles, plan original work and collect references. Gallery entries, photographs and brand assets are not automatically available for reuse; check individual rights.

**Previous update:** 116 numbered resources, including 19 newly added creative sites, and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Mobbin was already catalogued. Storyboard Directory remains an unverified bookmark; Making Software and SVG Guide are provisionally described using secondary sources, and Museum of Ads/Built by Designers have indexed descriptions without full direct page text. No tools installed or execution-tested.

 
## Agent-ready and production UI component catalogs

### 117 — Libraries.dev
- **Website:** https://libraries.dev/
- **Agent skill:** https://libraries.dev/skill
- **Repository:** https://github.com/Jakubantalik/Libraries.dev
- **Category:** Interactive UI effects, ML-powered UI utilities and agent skill.
- **Description:** A selection of UI effects and models for thinking indicators, illuminated borders, gooey transitions, voice visualization, agent avatars, metallic styling and image generation placeholders. Distortion Waves is already separately documented at entry 096.
- **Usage:** Copy an individual component prompt to your coding agent, or use the documented free skill installation command `npx skills add Jakubantalik/Libraries.dev`. The skill offers review, discovery and application workflows; use review first to identify suitable placement. Pro customization requires a paid plan.
- **Best for:** AI agent interfaces, voice feedback, chat composers and polished interaction states in Cursor, Noon and Ticha.
- **Status:** Official site and skill documentation reviewed; skill not installed or executed.

### 118 — Arc UI
- **Website:** https://uiarc.dev/
- **Category:** Animated React components, product blocks and screens.
- **Description:** Official catalog advertises 224 components and 110 blocks, spanning charts, forms, AI interaction, scheduling, dashboards, tables and animated controls.
- **Usage:** Choose a component from the site and follow its shadcn CLI or MCP installation guide. Free and Pro items are marked separately; align theme tokens and accessibility requirements.
- **Best for:** Fintech dashboards, data visualization, agent interfaces, scheduling and SaaS.
- **Status:** Official catalog inspected; no components installed.

### 119 — Bencho
- **Website:** https://bencho.dev/
- **Category:** Interactive React components and microinteraction library.
- **Description:** Interactive examples for charts, draggable planners, cards, audio controls, sliders, liquid tooltips, receipt interactions and confirmation flows.
- **Usage:** Browse the interactive preview and use each item's documented integration/source access. Check any licensing and access requirements, and test pointer, touch and keyboard behavior.
- **Best for:** Refined charts, microinteractions, delightful controls and payment confirmation UX.
- **Status:** Official catalog inspected; implementation and commercial terms not independently tested.

### 120 — BoardUI
- **Website:** https://boardui.com/
- **Category:** React design system for dashboards and agentic interfaces.
- **Description:** Official site lists 105 components including 19 charts, 21 Pro templates and 400+ design tokens. Designed in Figma, with React and Tailwind CSS implementations.
- **Usage:** Start from the free design system or review Pro templates, then follow the documentation, adapt semantic design tokens and connect to actual application data.
- **Best for:** Enterprise SaaS, analytics and consistent financial/admin dashboards such as Sencheq.
- **Status:** Official site inspected; free and paid options available, not installed.

### 121 — Kobra Systems
- **Website:** https://kobra.systems/
- **Category:** Motion-rich shadcn-compatible React UI library.
- **Description:** Provider advertises 120+ components for generative UI, AI-agent interfaces, data tables, charts, form controls, layout, navigation and feedback, with motion and accessibility features.
- **Usage:** Browse free and Pro components, follow each item's install or source instructions and adapt to your existing React stack. Audit keyboard navigation and reduced-motion behavior.
- **Best for:** Agent workflows, chat, approval interfaces, CRM dashboards and tactile controls.
- **Status:** Official site inspected; no components execution-tested.

### 122 — Watermelon UI
- **Website:** https://ui.watermelon.sh/
- **Repository:** https://github.com/WatermelonCorp/watermelon-platform
- **Registry listing:** https://www.shadcn.io/awesome/item/watermelon-ui
- **Category:** React / Tailwind / shadcn UI registry.
- **Description:** Free open-source component catalog described as including animated UI, blocks, dashboards and templates, with MCP discovery. Counts vary between indexed sources; confirm the current registry before relying on a precise number.
- **Usage:** Review the repository and official registry instructions, then use the specific component's shadcn registry URL or copy its source. Inspect dependencies and license before shipping.
- **Best for:** Low-cost component discovery, dashboards, landing sections and AI application interfaces.
- **Status:** Homepage could not be fetched directly; linked public repository and external registry listing are accessible. The listings describe MIT licensing; verify the repository and asset-specific notices. No components installed.

### Updated existing entries
- beUI (083) — added the paid Pro catalog at https://pro.beui.dev/; a distinct access tier, not counted as another resource.
- affectUI (026) — updated the working www URL, documentation and current catalog verification.

**Previous update:** 122 numbered resources and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Six new catalogs, two existing entries updated. Watermelon UI is provisionally verified via its linked repository and external listing, not a directly accessible home page. No packages or skills installed or execution-tested.

 
## Stock visuals, launch-video references and design skill bookmarks

### 123 — Lummi
- **Website:** https://lummi.ai/
- **Documentation:** https://docs.lummi.ai/
- **FAQ:** https://docs.lummi.ai/about-lummi/faq
- **Category:** Human-curated AI-generated stock image library and visual tools.
- **Description:** Searchable collection of AI-created images for design projects, with optional image creation, retouching, reframing, upscaling and background removal.
- **Usage:** Search by topic, mood or visual direction; download the suitable image and adapt it to the original design. Most images have free downloads; premium images and higher-quality exports may require Pro.
- **Best for:** Website hero imagery, presentations, marketing graphics and app onboarding visual assets.
- **Licensing:** Official FAQ allows personal and commercial use without attribution, subject to redistribution and competing-service restrictions. Review current terms before use.
- **Status:** Official documentation and FAQ verified; direct homepage unavailable through lookup, downloads and tools not tested.

### 124 — Refs
- **Website:** https://refs.video/
- **Category:** Launch film, advertising, motion design and product-demo reference archive.
- **Description:** Searchable collection of video references with shot-by-shot breakdowns of pacing, cuts, composition and motion. Includes industry/style categories, agent-ready prompts or blueprints and an advertised MCP integration.
- **Usage:** Find relevant references for the product, study shot durations, narrative structure and visual techniques, then create an original storyboard using your own brand, footage and motion. Some reference tools and access require Pro. Avoid copying protected footage, music or distinctive visual sequences.
- **Best for:** Product walkthroughs and launch films for Sencheq, Pictora, Seeq, Songsim Pay and other projects.
- **Status:** Official archive inspected; no footage downloaded, MCP or editing tools installed.

### 125 — Lounchpad
- **Website:** https://lounchpad.com/
- **Potential skill subdomain from public posts:** https://skill.lounchpad.com/
- **Category:** Provisionally associated with design and AI-agent skills.
- **Description:** Public social posts mention it as a design resource and advertise a related enterprise skill catalog; actual contents, pricing, capabilities and licensing could not be independently confirmed.
- **Usage:** Retain as a bookmark; review the live website, any skill instructions and their terms before using or installing anything.
- **Status:** Main address, www and skill subdomain unavailable through direct lookup. Public social mentions found; details unverified. No installation attempted.

### Already catalogued from this list
- affectUI (026) — https://affectui.com/
- Jitter (014) — https://jitter.video/
- The Component Gallery (077) — https://component.gallery/
- Recordmee 3D (021) — https://3d.recordmee.com/ (still unverified)
- Hugeicons (059) — https://hugeicons.com/
- Recordmee (019) — https://recordmee.com/
- Backgrounds Supply Freebies (013) — https://backgrounds.supply/freebies

**Previous update:** 125 numbered resources and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Three new resources added; seven existing entries cross-referenced. Lounchpad remains provisionally described, Recordmee 3D is still unverified, and Lummi's official documentation was accessible despite the homepage being unavailable. No tools installed or execution-tested.

 
## Anti-generic design skills: agent team workflow

### 126 — Design Anti-Slop
- **Repository:** https://github.com/prathameshagrawal/design-anti-slop
- **Skill folder:** https://github.com/prathameshagrawal/design-anti-slop/tree/main/skills/design-anti-slop
- **Category:** Structural design and product-specific visual critique.
- **Description:** A skill for making landing pages and dashboards feel specific to the actual product rather than a generic template. The README describes a 25-pattern catalog covering visual presentation, page composition and conceptual quality. It supports pre-build clarification and post-build audits ranked by impact.
- **Usage:** The repository documents `npx skills add https://github.com/prathameshagrawal/design-anti-slop --skill design-anti-slop`. Read the skill and assess its instructions before installing. Use it to clarify design intent, improve information hierarchy and critique the implemented UI.
- **Best for:** Avoiding repetitive card grids, decorative rather than informative charts, generic messaging and missing functional states. Judge stylistic choices by the product brief rather than automatically banning a color or effect.
- **License:** README states MIT; check pinned repository contents before redistribution.
- **Status:** Full repository link resolved from supplied prefix; public README inspected, no installation or execution performed.

### The other nine repositories were already catalogued

| Role | Resource | Repository |
|---|---|---|
| Components | affectUI (026) | https://github.com/flohoeller/affectui |
| Self-review | Impeccable (041) | https://github.com/pbakaus/impeccable |
| UX rules | UI UX Pro Max (044) | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Landing pages | Taste Skill (040) | https://github.com/Leonxlnx/taste-skill |
| Dashboards | No Slop UI (046) | https://github.com/LeoStehlik/no-slop-ui |
| Official skills | Anthropic Skills (045) | https://github.com/anthropics/skills |
| Moodboard first | No Slop Design (047) | https://github.com/agshinrajabov/no-slop-design |
| Brand pages | Hallmark (042) | https://github.com/Nutlope/hallmark |
| Motion polish | Emil Kowalski Skills (043) | https://github.com/emilkowalski/skills |

### Suggested design-agent team workflow
1. Research and moodboard: No Slop Design. Define user needs, product direction and a cohesive visual language; produce a project-specific DESIGN.md.
2. UX and layout: UI UX Pro Max and Design Anti-Slop. Prioritize real tasks, responsive layouts, functional states, readability and visual hierarchy.
3. Brand and page direction: choose Taste Skill or Hallmark depending on the project brief. Build original compositions from your own branding and assets.
4. Implementation: affectUI for compatible agent/product components and No Slop UI for dashboard and form quality. Select official Anthropic skills when relevant to the task.
5. Motion: use Emil Kowalski Skills to refine deliberate transitions and feedback while respecting reduced motion.
6. Independent critique: Impeccable and Design Anti-Slop. Inspect implemented screens on desktop and mobile, verify real product flows and resolve the most impactful issues.

**Coordination rule:** Keep one project-specific design system as the shared source of truth. Do not apply conflicting design instructions blindly or install every skill by default. Review licenses, instructions and dependencies, and validate outputs on real devices.

**Previous update:** 126 numbered resources and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). One new skill added; nine existing resources cross-referenced. Team workflow is a suggested use plan, not a deployed swarm. No skills installed, executed or deployed.

 
## Vibe-coding resources by design problem

### 127 — Kage
- **Website:** https://kage.design/
- **Category:** UI inspiration and coding-agent design prompts.
- **Description:** Browsable real-product interface references organized by component, industry and product. Converts design references into prompts for tools such as Codex, Claude Code and Cursor.
- **Use:** Find relevant patterns and use their principles to create an original project-specific design brief. Do not copy entire proprietary interfaces.
- **Status:** Official site inspected; prompt output not tested.

### 128 — AppShot Gallery
- **Website:** https://appshot.gallery/
- **Official working page:** https://www.appshot.gallery/about
- **Category:** App Store screenshot and app icon inspiration.
- **Description:** Curated gallery of app marketing screenshots and icons, now part of OGimage.gallery. The about page also advertises an MCP screenshot generator for your own app screenshots.
- **Use:** Plan original store listings for Seeq, Noon and Cursor; use actual screenshots from your app and truthful feature descriptions.
- **Status:** Official www about page reviewed; main bare domain unavailable, MCP not tested.

### 129 — 404s
- **Website:** https://404s.design/
- **Category:** Creative error-page reference gallery.
- **Description:** Curated examples of how real websites handle missing pages, including typography, illustration and navigation back to useful content.
- **Use:** Design an original, helpful 404 page with clear recovery actions and accessible messaging.
- **Status:** Official gallery inspected.

### 130 — DESIGNmd
- **Website:** https://designmd.ai/
- **Category:** AI-readable design system reference community.
- **Description:** Collection of reusable DESIGN.md style guides and design-system examples for coding agents; MCP advertised.
- **Use:** Explore suitable design-system guidance and adapt the color, type, spacing and component rules into your project's own DESIGN.md. Review individual content terms and brand rights before reuse.
- **Status:** Official site inspected; MCP not tested.

### 131 — Motion Primitives
- **Website:** https://motion-primitives.com/
- **Documentation:** https://motion-primitives.com/docs
- **Repository:** https://github.com/ibelick/motion-primitives
- **Category:** Open-source React motion components.
- **Description:** Motion and Tailwind CSS UI primitives for adding animated effects to interfaces.
- **Use:** Select source components using the repository or documentation and integrate them with the existing React design system. Test focus, reduced motion, responsive behavior and performance.
- **License:** MIT per repository README; project described as beta.
- **Status:** Website/docs could not be fetched directly; public GitHub repository and README verified. No components tested.

### 132 — MicroKit UI
- **Website:** https://microkit.co/
- **Repository:** https://github.com/henriquegpb/microkit
- **Category:** React and CSS microinteraction components and agent skill.
- **Description:** Interactive controls for click feedback, inputs, toasts, loading, validation and other interface states. Official site advertises shadcn registry support and a creative Studio.
- **Use:** Select an interaction and follow its component-specific installation instructions. The site documents `npx skills add henriquegpb/microkit` for the agent skill. Use one motion language across a product.
- **Status:** Official gallery inspected; not installed or tested.

### 133 — Scrolltide UI
- **Website:** https://www.scrolltide.co/ui
- **Supplied link:** https://scrolltide.co/ui
- **Parent resource:** Scrolltide (054).
- **Category:** Complete React dashboards and app-screen prompts.
- **Description:** Official catalog lists 32 complete UI screen concepts, including finance, commerce, analytics and other product categories, with loading and empty states.
- **Use:** Select a relevant prompt, adapt it to the product's real data model and business flows, and validate all states; paid Yearly/Lifetime access advertised.
- **Status:** Official www page verified; no paid content accessed.

### 134 — Scrolltide Components
- **Website:** https://www.scrolltide.co/components
- **Supplied link:** https://scrolltide.co/components
- **Parent resource:** Scrolltide (054).
- **Category:** Animated React component prompts and source.
- **Description:** Official catalog lists 189 components spanning buttons, cards, navigation, inputs, loading, 3D elements and backgrounds.
- **Use:** Choose an individual component and integrate it with your own content, design tokens and data. Paid Yearly/Lifetime access advertised; review component-specific dependencies.
- **Status:** Official www page verified; not installed or downloaded.

### 135 — Scrolltide shadcn
- **Website:** https://www.scrolltide.co/shadcn
- **Supplied link:** https://scrolltide.co/shadcn
- **Parent resource:** Scrolltide (054).
- **Category:** Animated components compatible with shadcn/ui.
- **Description:** Buttons, toggles, toolbars, inputs and gesture-based controls with tactile motion. Official page lists 21 components, not the 40+ in the supplied list.
- **Use:** Copy the prompt or download the registry file with suitable access and follow the shadcn installation instructions; integrate theme and styles. Independent from the official shadcn project.
- **Status:** Official www page verified; paid Yearly/Lifetime access advertised, not tested.

### 136 — Scrolltide Shaders
- **Website:** https://www.scrolltide.co/shaders
- **Supplied link:** https://scrolltide.co/shaders
- **Parent resource:** Scrolltide (054).
- **Category:** Animated WebGL shader backgrounds.
- **Description:** Official catalog lists 277 designs, including animated gradients, metallic surfaces, halftones and auroras. Provider offers React components, MP4 loops and still-image formats.
- **Use:** Match effects to original branding, select an appropriate format, and test performance, contrast and limited-motion behavior. Provide static fallbacks.
- **Status:** Official www page verified; paid Yearly/Lifetime access advertised, no assets downloaded.

### 137 — Scrolltide Videos
- **Website:** https://www.scrolltide.co/videos
- **Supplied link:** https://scrolltide.co/videos
- **Parent resource:** Scrolltide (054).
- **Category:** Code-driven motion graphics templates.
- **Description:** Official catalog lists 200 short Remotion/React video graphics for logo reveals, launches, promotions, charts and countdowns, with wide, square and vertical layouts.
- **Use:** Adapt source or prompts to your own copy, brand and imagery, render to MP4, and verify applicable Scrolltide and Remotion license terms before using. Avoid using protected reference music.
- **Status:** Official www page verified; paid Yearly/Lifetime access advertised, no templates rendered.

### Existing resources from this list (17, not duplicated)

| Resource | Existing entry | Link |
|---|---:|---|
| Scrolltide | 054 | https://scrolltide.co/ |
| Minimal Gallery | 071 | https://minimal.gallery/ |
| Refero Styles | 055 | https://styles.refero.design/ |
| Component Gallery | 077 | https://component.gallery/ |
| Navbar Gallery | 022 | https://navbar.gallery/ |
| Footer Design | 023 | https://footer.design/ |
| CTA Gallery | 051 | https://cta.gallery/ |
| Kinetics | 078 | https://kinetics.colorion.co/ |
| shadcn/ui | 069 | https://ui.shadcn.com/ |
| Aceternity UI | 076 | https://ui.aceternity.com/ |
| mapcn | 073 | https://mapcn.dev/ |
| Liquid Glass | 072 | https://glass.samasante.com/ |
| CSS Text Effects | 079 | https://text-effects.colorion.co/ |
| Circle Loaders | 080 | https://circleloaders.dominikakissi.com/ |
| Gradient Buttons | 075 | https://gradientbuttons.colorion.co/ |
| Kitbitz | 068 | https://kitbitz.art/ |
| 3Dicons | 024 | https://3dicons.co/ |

**Verification notes:** Component Gallery currently reports 2,563 examples, rather than 2,600+ in the supplied list. CTA examples are design references, not independently proven conversion winners. Scrolltide counts are provider-reported at time of lookup and may change.

**Previous update:** 137 numbered resources (including five distinct Scrolltide subcatalogs) and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Eleven new resources added, seventeen previously catalogued. Motion Primitives verified through its repository; all remaining ten new destinations verified through official pages. No packages or templates installed or execution-tested.

 
## UI design engineering, agent integrations and browser QA

### 138 — Interface Design
- **Repository:** https://github.com/Dammyjay93/interface-design
- **Skill:** https://github.com/Dammyjay93/interface-design/blob/main/.claude/skills/interface-design/SKILL.md
- **Category:** Product UI design engineering skill.
- **Description:** A craft-focused workflow for interactive applications, dashboards, admin interfaces, tools and settings. It emphasizes product context, visual hierarchy, consistent tokens, interaction states and reusable design decisions.
- **Usage:** Repository documents `npx skills add https://github.com/dammyjay93/interface-design --skill interface-design`. Review the instructions, use project-specific scope when appropriate, and establish interface direction before implementation.
- **Best for:** Sencheq, Pictora, Cursor and complex application interfaces, rather than marketing landing pages.
- **Status:** Public repository and skill instructions reviewed; not installed.

### 139 — VoltAgent Awesome Claude Code Subagents (candidate match)
- **Repository:** https://github.com/VoltAgent/awesome-claude-code-subagents
- **UI designer subagent:** https://github.com/VoltAgent/awesome-claude-code-subagents/blob/main/categories/01-core-development/ui-designer.md
- **Alternative possible match:** https://github.com/VoltAgent/awesome-agent-skills (redirects to https://github.com/VoltAgent/claude-code-skills)
- **Category:** Specialized development agents and skill discovery.
- **Description:** Subagent collection includes a UI design specialist and other engineering roles; the alternate repository indexes agent skills across supported coding tools.
- **Usage:** Select and review only the relevant agent definition or skill, adapt it to the actual agent platform, and constrain tools and permissions by role.
- **Best for:** Separating product design, frontend implementation, testing and accessibility reviews in an agent team.
- **Status:** Both candidate repositories verified. The supplied prefix was insufficient to determine which was intended, so both links are retained under one provisional entry; not deployed.

### 140 — 21st MCP (formerly Magic MCP)
- **Repository:** https://github.com/21st-dev/magic-mcp
- **Service and setup:** https://21st.dev/mcp
- **Related resource:** 21st.dev component catalog (067).
- **Category:** MCP for UI reference search and component integration.
- **Description:** Connects coding agents with UI component source, design choices and visual review workflows. The original Magic MCP package is now a compatibility proxy for the newer unified 21st MCP service.
- **Usage:** Follow the current setup instructions at https://21st.dev/mcp; the inspected repository recommends `npx -y @21st-dev/cli@latest setup` for new setups. Review client configuration, authenticate only as required, and verify component-specific licenses.
- **Best for:** Discovering reusable elements and improving a coding agent's frontend design workflow.
- **Status:** Official repository and migration notes inspected; no MCP installed or authenticated.

### 141 — Magic UI
- **Repository:** https://github.com/magicuidesign/magicui
- **Website:** https://magicui.design/
- **Category:** Animated frontend component library.
- **Description:** Copy-in React UI elements and effects using Motion, Tailwind CSS and shadcn-compatible patterns.
- **Usage:** Choose a component and follow its documentation, then customize the source to suit your application, design tokens and performance requirements.
- **License:** Main repository lists MIT; check any separately licensed premium material.
- **Best for:** Original landing pages, tasteful microinteractions and animated sections.
- **Status:** Public repository verified; not installed or tested.

### 142 — Figma Context MCP
- **Repository:** https://github.com/GLips/Figma-Context-MCP
- **Category:** Figma-to-code context bridge for coding agents.
- **Description:** MCP server that retrieves and condenses Figma layout and style metadata so coding agents can implement user-authorized designs from file, frame or group links.
- **Usage:** Follow repository setup for your MCP client; use authorized Figma access and give the agent the relevant design link. Protect credentials and avoid sharing private file contents with unapproved services.
- **Best for:** Implementing owned or licensed product mockups and maintaining design-to-code consistency.
- **Status:** Official repository workflow inspected; no Figma access or server configured.

### 143 — Vercel Agent Browser
- **Repository:** https://github.com/vercel-labs/agent-browser
- **Documentation:** https://agent-browser.dev/
- **Category:** Browser automation CLI for AI agents.
- **Description:** Browser navigation, structured interface inspection, interaction, screenshot and automation tooling useful for visual validation and functional checks on web projects.
- **Usage:** Repository documents `npm install -g agent-browser` and `agent-browser install` for browser setup, with project-install options also available. Test your own local or authorized sites in an isolated browser session.
- **Best for:** Agent-driven visual QA, responsive checks and real interaction verification.
- **Status:** Official repository inspected; no package installed or browser launched for testing.

### 144 — Chrome DevTools MCP
- **Repository:** https://github.com/ChromeDevTools/chrome-devtools-mcp
- **Documentation:** https://developer.chrome.com/docs/devtools/agents
- **Category:** Browser debugging, performance inspection and UI QA.
- **Description:** Provides coding-agent access to Chrome DevTools through MCP and CLI, including screenshot capture, console and network inspection, performance traces and browser automation.
- **Usage:** Follow the repository's client-specific installation and use an isolated, authorized browser environment. Inspect rendering issues, performance and real interaction behavior; avoid exposing personal browser profiles or credentials.
- **License:** Apache-2.0 per public repository.
- **Best for:** Diagnosing frontend bugs, layout issues and expensive rendering or animation.
- **Status:** Public README inspected; no MCP connected or execution tested.

### 145 — Playwright MCP (candidate match)
- **Repository:** https://github.com/microsoft/playwright-mcp
- **Alternative possible match:** https://github.com/microsoft/playwright
- **Category:** Browser testing and structured browser automation.
- **Description:** Playwright MCP exposes browser interaction tools based on accessibility-tree data for agents. The related Playwright framework enables repeatable web end-to-end tests.
- **Usage:** Follow the MCP repository's installation guide (Node.js 20+ documented), test authorized environments and verify flows including navigation, forms, loading, failure and responsive behavior. Use normal Playwright for automated regression suites as appropriate.
- **Best for:** Testing UI behavior and production readiness of web projects, alongside screenshot-based visual reviews.
- **Status:** Playwright MCP public repository verified; the original truncated prefix could also refer to core Playwright, so both links are preserved. No tools installed or executed.

### Previously catalogued
- UI UX Pro Max (044): https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- Anthropic Official Agent Skills (045): https://github.com/anthropics/skills
- Impeccable (041): https://github.com/pbakaus/impeccable
- shadcn/ui (069): https://github.com/shadcn-ui/ui

**Suggested workflow:** Use design skills for hierarchy and tokens, licensed component libraries for implementation, and browser/DevTools/Playwright tools to verify behavior and quality. Browser agents and MCP servers are tooling, not substitutes for user research or independent human judgment.

**Previous update:** 145 numbered resources (including two provisional candidate matches) and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Eight new entries added, four previously catalogued. Truncated links are inferred from verified matching repositories; VoltAgent and Playwright have plausible alternatives. No packages, MCP servers or skills installed or executed.

 
## Distinctive UI libraries, motion and data visualization

### 146 — HorizonX
- **Website:** https://horizonx.so/
- **Category:** Premium UI kits, templates, code components and creative effects.
- **Description:** Library of editable UI kits, Figma files, templates and interactive code-export tools, including shaders, textures, mockups and visual treatments.
- **Usage:** Browse previews, choose assets suitable for the product, check subscription and license terms, then customize the selected code or artwork to match the project's design system.
- **Best for:** Creative product landing pages, premium visual assets, cinematic sections and artistic interface details.
- **Status:** Official website inspected; paid subscription advertised. No downloads or purchases made.

### 147 — Transitions.dev
- **Website:** https://transitions.dev/
- **Repository:** https://github.com/Jakubantalik/transitions.dev
- **Motion skill:** https://transitions.dev/skill.html
- **Category:** UI motion examples, transition tools and agent motion guidance.
- **Description:** Official catalog lists 66 crafted transitions, including modal and panel animations, number changes, menus, notification feedback and page transitions. Includes a component builder, motion skills, agent-oriented tools and MCP integration.
- **Usage:** Select a relevant transition or read the motion skill, follow component-specific instructions, and integrate it using consistent timing, easing and reduced-motion support. Free and Pro options differ.
- **Best for:** App interaction polish, state changes, navigation and meaningful confirmation feedback in Cursor, Noon and web products.
- **Status:** Official website, motion skill page and linked GitHub repository located; no integration or execution tested.

### 148 — Evil Charts
- **Website:** https://evilcharts.com/
- **Repository:** https://github.com/legions-developer/evilcharts
- **Category:** Interactive animated React chart components.
- **Description:** Data visualization library styled for shadcn/ui. Official site describes charts built with Recharts and Apache ECharts, with reusable component examples.
- **Usage:** Select the chart matching the data's actual meaning, follow its implementation requirements and customize styling, labels, tooltips and responsive behavior. Review chart accessibility and license terms.
- **Best for:** Sencheq business analytics, Songsim Pay payment analytics, Onwrapped visualizations and other data dashboards.
- **Status:** Official website and linked public GitHub repository verified; components not installed or tested.

### Already catalogued from this list (7)
- affectUI (026) — https://affectui.com/
- Libraries.dev (117) — https://libraries.dev/
- Bencho (119) — https://bencho.dev/
- BoardUI (120) — https://boardui.com/
- beUI (083) — https://beui.dev/
- Arc UI (118) — https://uiarc.dev/
- Kobra Systems (121) — https://kobra.systems/

**Previous update:** 148 numbered resources and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Three new resources added with verified official websites; seven existing entries cross-referenced. No packages or skills installed, executed or purchased.


## Essential creative workflow bookmarks

#### Design research and UX

### 149 — DesignBookmark
- **Website:** https://designbookmark.com/
- **Motion library:** https://designbookmark.com/motion — animated component previews, selected source code and agent prompts; some content is Pro.
- **Category:** Design resource directory.
- **Description:** Searchable directory of design, AI, development and creative tools, with motion references, skills, inspiration and MCP listings.
- **Use:** Find a suitable tool by category and price; keep this master directory as a curated subset.
- **Status:** Official website inspected.

### 150 — Laws of UX
- **Website:** https://lawsofux.com/
- **Category:** UX psychology and principles.
- **Description:** Reference explaining concepts such as cognitive load, choice overload, Fitts's law and chunking.
- **Use:** Use the principles to evaluate real user tasks, navigation, choice architecture and interface feedback; validate with user research.
- **Status:** Official website inspected.

### 151 — Checklist Design
- **Website:** https://checklist.design/
- **Category:** UI/UX quality checklists.
- **Description:** Checklists for interface components, web and mobile pages, and user flows, including states and responsiveness.
- **Use:** Use during design QA for forms, authentication, checkout, accessibility and error states.
- **Status:** Site title accessible but direct page text unavailable; secondary overview at https://hellostack.io/design/checklist reviewed.

### 152 — Lapa Ninja
- **Website:** https://lapa.ninja/
- **Category:** Landing page and website references.
- **Description:** Curated gallery of website examples filterable by industry, type and style; MCP advertised.
- **Use:** Research original landing page composition, typography and hierarchy before developing a differentiated design.
- **Status:** Official www website inspected; MCP not tested.

#### Color, type and theme systems

### 153 — Huemint
- **Website:** https://huemint.com/
- **Category:** AI-assisted color palette generator.
- **Description:** Uses machine learning to generate color schemes for branding, websites and graphics.
- **Use:** Explore palettes and assign semantic color roles; check contrast and adapt to your own brand.
- **Status:** Official website inspected.

### 154 — tweakcn
- **Website:** https://tweakcn.com/
- **Category:** Visual Tailwind and shadcn theme editor.
- **Description:** Visual theme customization tool and presets for shadcn/ui components; open source repository at https://github.com/jnsahaj/tweakcn.
- **Use:** Build your own theme, export or adapt the design tokens, then validate light/dark variants and contrast.
- **Status:** Official site title and public README verified; repository lists Apache-2.0. No editor execution tested.

### 155 — Collletttivo
- **Website:** https://www.collletttivo.it/
- **Category:** Open-source type foundry.
- **Description:** Independent type-design collective with a collection of open-source typefaces, including Apfel Grotezk, Absans and Coconat.
- **Use:** Select a font suited to branding or editorial work; inspect individual font licenses, language coverage and webfont options.
- **Status:** Official www site reviewed; supplied bare https://collletttivo.it/ was inaccessible.

### 156 — Color Hunt
- **Website:** https://colorhunt.co/
- **Category:** Curated color palettes.
- **Description:** Hand-picked color combinations filterable by themes, moods and color families.
- **Use:** Gather palette directions and adapt them into accessible semantic design tokens.
- **Status:** Official indexed page verified; direct opens unavailable.

#### Icons, illustrations and graphics

### 157 — SVG Repo
- **Website:** https://svgrepo.com/
- **Category:** SVG icon and vector asset search.
- **Description:** Large catalog of open-licensed vector graphics, with search, collections and basic color/size editing.
- **Use:** Choose cohesive icon sets or illustrations and export SVG/PNG; confirm each asset's actual license and attribution requirements.
- **Status:** Official www gallery inspected.

### 158 — Storyset
- **Website:** https://storyset.com/
- **Category:** Customizable illustration library.
- **Description:** Freepik illustration catalog with multiple styles, editable colors and backgrounds, animation options and Figma integration.
- **Use:** Create cohesive onboarding, empty states, training visuals and marketing scenes. Check provider terms and attribution requirements.
- **Status:** Official website inspected; no assets downloaded.

### 159 — Neat Icons
- **Website:** https://neaticons.com/
- **Category:** Coordinated animated icon library.
- **Description:** Official site lists 1,510 unique icons in six styles (9,060 variants), including motion, Figma assets and SVG.
- **Use:** Choose one style for a product, review free versus paid asset rights, and add only needed symbols/animations.
- **Status:** Official website inspected; no paid access or download.

### 160 — Icônes
- **Website:** https://icones.js.org/
- **Category:** Open-source icon set explorer.
- **Description:** Iconify-powered search across a large number of icon collections. Machine-readable agent documentation at https://icones.js.org/llms.txt.
- **Use:** Search for icons by name, filter by style or license, and copy SVG or identifiers while retaining required notices.
- **Status:** Official agent-readable documentation inspected; licenses vary by icon collection.

### 161 — Blobmaker
- **Website:** https://blobmaker.app/
- **Category:** Historical generative SVG shape tool.
- **Description:** Historically generated adjustable organic SVG shapes. The live bare and www domains now show a domain-auction page, not the design tool.
- **Use:** Preserved as an inactive bookmark; do not submit information to the parked page. Book of Shapes (112) is an already saved alternative for generative SVG patterns.
- **Status:** Historical indexed description found; both Blobmaker and its previously referenced successor haikei.app currently appear parked.

#### Motion, media and reusable design assets

### 162 — Shotreel
- **Website:** https://shotreel.app/
- **Category:** Looping showcase video creator.
- **Description:** Browser-based tool for turning supplied images and short clips into animated showcases using motion templates, custom frames, backgrounds and branding.
- **Use:** Use product screenshots or owned artwork to make original looping product demos/social clips. Free account required for exports; higher resolution and templates may require Pro.
- **Status:** Official website inspected; no account created or video rendered.

### 163 — Easings.net
- **Website:** https://easings.net/
- **Category:** Animation easing reference.
- **Description:** Visual reference of easing curves, including sine, cubic, elastic, back and bounce functions.
- **Use:** Choose intentional acceleration/deceleration for UI transitions; implement appropriate CSS or animation-engine curves and reduced-motion alternatives.
- **Status:** Official website inspected.

### 164 — Slidshift
- **Website:** https://slidshift.com/
- **Category:** Editable slide designs and presentation templates.
- **Description:** Searchable library of slides for Figma, PowerPoint, Keynote, Google Slides and AI workflows, with free and paid tiers.
- **Use:** Use to inform original pitch decks and presentations; edit the content, validate any numerical claims and check asset licensing.
- **Status:** Official website inspected; no slides exported or purchased.

### 165 — Squoosh
- **Website:** https://squoosh.app/
- **Category:** Local browser image compression.
- **Description:** Image optimization utility with compression settings and visual comparisons. The official page states that image processing stays on the device.
- **Use:** Compress original web/mobile assets to reduce loading time and compare quality before replacing files.
- **Status:** Official website inspected; no image uploaded or compressed.

### 166 — DjectStudio
- **Website:** https://djectstudio.com/
- **Category:** Design templates and asset marketplace.
- **Description:** Designer-made website templates, Figma kits, code components, slide decks, icons and mockups, with free and paid resources.
- **Use:** Choose a template or asset with appropriate rights, adapt it to the project's brand, and verify the actual implementation and responsive states.
- **Status:** Official website inspected; no purchases or downloads.

### Already catalogued
- affectUI (026) — https://affectui.com/
- Animista (086) — https://animista.net/

**Previous update:** 166 numbered resources (including inactive and provisionally verified bookmarks) and 1 unresolved earlier source link (https://t.co/DoLOPOKPtl). Eighteen new entries, two existing links cross-referenced. Blobmaker is currently parked; Checklist Design and Color Hunt have limited direct verification. No tools installed, purchased or execution-tested.


## Cinematic website design and AI visual asset workflows

### 167 — GetLayers AI
- **Website:** https://www.getlayers.ai/
- **Tools:** https://www.getlayers.ai/tools
- **Studio:** https://studio.getlayers.ai/
- **Documentation:** https://www.getlayers.ai/docs
- **Category:** Agent-ready website design prompts, interactive sections, 3D scenes, visual assets and AI design effects.
- **Description:** A curated library of immersive website and section prompts, 3D scenes, gradients and backgrounds. Its creative tools support effects such as kinetic typography, particle forms, fluid and shader backgrounds, image motion and dither treatments. The Studio offers AI-generated imagery, video and 3D assets.
- **Usage:** Browse a relevant design direction, adapt its prompt or licensed assets to an original product brief, and use the coding agent to implement and test the result. The official docs describe an MCP integration at https://mcp.getlayers.ai/mcp (verify client compatibility, authentication, pricing and credit requirements before setup).
- **Best for:** Cinematic landing pages, product hero assets, launch visuals and distinctive motion for Sencheq, Pictora, Onwrapped and other web products.
- **Status:** Official website and indexed official tools/docs reviewed on 2026-12-25; no account, purchase, generation or MCP setup performed.

### Cross-references
- Kage (127) — https://kage.design/ — existing entry; official site rechecked.
- Minimal Gallery (071) — https://minimal.gallery/websites/ — direct gallery link added to existing entry; direct retrieval encountered a verification page.

**Previous update:** 167 numbered resources and one unresolved earlier source link (https://t.co/DoLOPOKPtl). One new entry added; two existing resources cross-referenced without duplication. No tools installed, purchased or execution-tested.


## Motion studio: animation research, production and runtime libraries

### 168 — Eyecandy
- **Website:** https://eyecannndy.com/
- **Category:** Motion, film and visual-technique reference library.
- **Description:** Categorized examples of cinematography, camera movement, editing, composition and animation techniques.
- **Use:** Research transitions, framing, pacing and product-video concepts before creating original motion studies or storyboards.
- **Status:** Official gallery inspected; reference media rights remain with their respective owners.

### 169 — Godly
- **Original bookmark:** https://godly.website/
- **Working gallery:** https://godly.design/sites/
- **Category:** Curated website and visual design inspiration.
- **Description:** Gallery of notable websites and other design work, useful for studying layout, typography, art direction and motion.
- **Use:** Build moodboards and select transferable website interaction principles for original landing pages.
- **Status:** Original domain could not be retrieved directly. Current Godly Design gallery and corroborating results located; no redirect assumed.

### 170 — Lenis
- **Original bookmark:** https://lenis.darkroom.engineering/
- **Current website:** https://lenis.dev/
- **Category:** Web smooth-scroll JavaScript library.
- **Description:** Smooths wheel, touch and trackpad scrolling and supports synchronization with scroll-linked visual effects.
- **Use:** Create intentional scroll-driven storytelling and synchronized WebGL/DOM scenes; avoid interfering with keyboard navigation, native scrolling or reduced-motion settings. Use only if appropriate for the site.
- **Status:** Original URL redirected to official Lenis website; installation not tested.

### 171 — Cavalry
- **Website:** https://cavalry.studio/
- **Category:** Desktop 2D animation and procedural motion graphics.
- **Description:** Real-time motion design software for macOS and Windows with scalable graphics systems, text animation, Lottie export and data-driven animation.
- **Use:** Design original explainer sequences, motion branding and reusable product-video graphics; verify selected export compatibility.
- **Status:** Official site reviewed; desktop software not downloaded or tested.

### 172 — Unicorn Studio
- **Website:** https://www.unicorn.studio/
- **Category:** Visual WebGL shader and interaction design studio.
- **Description:** Layer-based editor for combining custom shaders, text, images, motion and interactive web effects. Official site describes timelines, cursor/scroll interactions and agent/MCP support.
- **Use:** Create original interactive hero backgrounds, glass, particle effects and branded motion; inspect embedding, pricing, licensing and performance before integration.
- **Status:** Official site reviewed; no account created, MCP configured or export tested.

### 173 — Rive
- **Website:** https://rive.app/
- **Category:** Interactive animation authoring and cross-platform runtime.
- **Description:** Editor and runtime ecosystem for responsive animated graphics, state-driven interfaces, characters and interactive scenes.
- **Use:** Build original onboarding characters, animated controls, feedback states and gestures for web or native applications. Check target SDK, file size and editor/export terms.
- **Status:** Official site reviewed; no editor or runtime installed.

### 174 — GSAP
- **Website:** https://gsap.com/
- **Documentation:** https://gsap.com/docs/
- **Category:** JavaScript animation engine.
- **Description:** Timeline-based tweening engine with scroll, SVG, text and UI animation tooling.
- **Use:** Build complex coordinated page transitions, product storytelling, scroll-linked sequences and interactive web experiences. Verify package/plugin terms, cleanup, accessibility and performance.
- **Status:** Official site reviewed; not installed or benchmarked.

### Cross-references from the motion studio list (8)
- 60fps (017) — https://60fps.design/
- Motionin.design (049) — https://motionin.design/
- Motion (031) — https://motion.dev/
- Theatre.js (088) — https://theatrejs.com/
- Spline (091) — https://spline.design/
- Paper Shaders (094) — https://shaders.paper.design/
- React Bits (057) — https://reactbits.dev/
- Refs (124) — https://refs.video/

**Motion selection guide:** Eyecandy and Godly for reference gathering; Lenis for smooth scrolling; GSAP and Motion for coded interaction; Cavalry for motion graphics production; Rive for responsive state-driven animations; Unicorn Studio, Spline and Paper Shaders for original graphics and shaders. Select compatible tools rather than stacking redundant animation engines.

## UI component libraries: foundations, complex controls and tactile interfaces

### 175 — coss ui
- **Website:** https://coss.com/ui
- **Category:** Accessible React component collection.
- **Description:** Cal.com-associated component source built on Base UI and Tailwind CSS, including form controls, dialogs, command palettes and AI chat composers.
- **Use:** Adopt and customize relevant components for scheduling, dashboards, forms and agent interfaces. Check compatibility with existing primitives and tokens.
- **Status:** Official site reviewed; no package or source installed.

### 176 — Kibo UI
- **Website:** https://www.kibo-ui.com/
- **Documentation:** https://www.kibo-ui.com/docs
- **Category:** shadcn-compatible extensible React component registry.
- **Description:** Open-source composable components for more involved tasks, including file dropzones, tables, QR codes and AI interface primitives.
- **Use:** Extend an existing shadcn/React project with selected complex components; validate file handling, permissions, accessibility and real data wiring.
- **Status:** Official www site and docs located; bare domain retrieval failed. No code installed.

### 177 — Radix Primitives
- **Website:** https://www.radix-ui.com/primitives
- **Category:** Headless React UI primitives.
- **Description:** Unstyled open-source building blocks designed around interaction behavior and accessibility, including dialogs, dropdown menus, popovers, sliders and tabs.
- **Use:** Build branded component systems with the project's own appearance, especially when accessible focus, keyboard and selection behavior are important. Test the resulting app's accessibility.
- **Status:** Official www site and documentation reviewed; no runtime tested.

### 178 — Preline UI
- **Website:** https://preline.co/
- **Category:** Tailwind CSS UI components, blocks and plugins.
- **Description:** Framework-flexible HTML/JavaScript/TypeScript components with free and premium blocks, templates, plugins and agent integration options.
- **Use:** Assemble responsive pages and standard UI sections in Tailwind projects, including projects that do not use React; verify interactive plugin integration and applicable asset terms.
- **Status:** Official site reviewed; no packages, MCP or templates installed.

### 179 — Tactile UI
- **Website:** https://tactileui.dev/
- **Category:** Hardware-inspired interactive component kit.
- **Description:** Controls, buttons, inputs, dials, meters, switches and page sections with physical-object-inspired styling and quieter alternatives.
- **Use:** Add purposeful tactile feedback to dashboards, creative tools, financial UI and settings without compromising legibility or interaction clarity. Check paid access, component rights and device compatibility; MCP access is advertised.
- **Status:** Official site reviewed; no purchase, account or MCP connection.

### Cross-references from the UI library list (5)
- shadcn/ui (069) — https://ui.shadcn.com/
- Bencho (119) — https://bencho.dev/
- Magic UI (141) — https://magicui.design/
- React Bits (057) — https://reactbits.dev/
- Aceternity UI (076) — https://ui.aceternity.com/

**Component selection guide:** Use existing shadcn, coss ui or Radix foundations as appropriate, Kibo for richer shadcn-compatible controls, Preline for Tailwind-first projects, and Tactile UI for purposeful hardware-inspired interactions. Bencho, Magic UI, React Bits and Aceternity can provide additional polish. Preserve project tokens and do not mix competing primitive systems needlessly.

**Previous update:** 179 numbered resources and one unresolved earlier source link (https://t.co/DoLOPOKPtl). Twelve new entries added and thirteen existing entries cross-referenced across the two lists. Godly's original domain, Kibo's bare domain and Radix's bare URL did not resolve directly; working official gallery or www alternatives were located. Public site/docs descriptions reviewed on 2026-12-25; no new tools installed, purchased or execution-tested.


## Creative visual effects and generative graphics

### 180 — ASCII Magic
- **Website:** https://www.ascii-magic.com/
- **Category:** Browser image/video processing and generative visual effects.
- **Description:** Converts supplied text, images or video into character-based art and creative treatments such as pixel art, halftone and glitch.
- **Use:** Prepare original abstract hero visuals, retro graphics, poster artwork, product demo effects and social assets. Review data-handling and commercial export terms for the selected tool.
- **Status:** Official site reviewed; no inputs processed or exports tested.

### 181 — Antlii
- **Website:** https://antlii.work/
- **Category:** Experimental browser graphics and creative coding tools.
- **Description:** Collection of generative tools, including FILTR for layered still and animated image effects and BOIDS for parameter-driven flocking motion.
- **Use:** Create bespoke textures, motion backgrounds, abstract artwork and procedural graphics; use compatible exports or original implementations.
- **Status:** Official project gallery reviewed; tools not executed.

### 182 — Efecto
- **Website:** https://efecto.app/
- **Category:** Browser-based image effects and dithering.
- **Description:** Creative effects tool for ASCII art, dithering and visual treatments, advertised for free.
- **Use:** Explore halftone, character-art and textured imagery for branded graphics; check available export options and licensing.
- **Status:** Official page title and minimal app shell retrieved; detailed controls not independently tested.

### 183 — Color4Bg
- **Website:** https://www.color4bg.com/
- **Category:** Abstract background and motion-loop generation.
- **Description:** Customizable generators for colorful animated backgrounds, gradients, fluid patterns and seamless loop videos.
- **Use:** Create original page backgrounds, posters, presentation imagery and video backdrops; tune palettes to product tokens and verify output rights and file sizes.
- **Status:** Official www site reviewed; no export tested.

### 184 — Constraint Systems
- **Website:** https://constraint.systems/
- **Repository collection:** https://github.com/constraint-systems
- **Category:** Experimental image, text and drawing interfaces.
- **Description:** Collection of browser-based creative experiments with unusual constraints, such as pixel flows, grids, image distortions and CSS-defined brushes.
- **Use:** Explore original generative mark-making, typography, digital textures and interaction concepts; inspect individual repository licenses before incorporating code.
- **Status:** Official root returned minimal content; public project repository collection and individual tools corroborate description. No tools executed.

### 185 — Repper
- **Website:** https://repper.app/
- **Category:** Seamless geometric pattern creation.
- **Description:** Tool for deriving coordinated repeating patterns from original artwork and images.
- **Use:** Design brand textures, print assets, packaging, illustration backgrounds and repeating web graphics. Check trial/subscription and commercial usage terms before export.
- **Status:** Official site reviewed; no trial started or patterns exported.

### 186 — NodeBox
- **Website:** https://nodebox.net/
- **Category:** Open-source node-based generative design and data visualization.
- **Description:** Visual programming tool for connecting operations, adjusting parameters and producing procedural graphics, typography and data-driven artwork.
- **Use:** Generate original visual systems, diagram assets, patterns and data-driven graphics for branding and product presentations. Verify desired export formats and platform requirements.
- **Status:** Official site reviewed; software not downloaded or executed.

### Cross-references from the visual tools list (5)
- DesignBookmark (149) — https://designbookmark.com/motion — motion subpage added; offers component previews, selected code/prompts and Pro material.
- Shotreel (162) — https://shotreel.app/
- Neat Icons (159) — https://neaticons.com/
- Slidshift (164) — https://slidshift.com/
- Backgrounds Supply (011, 013) — https://backgrounds.supply/ — main homepage added to existing resource family.

**Selection guide:** ASCII Magic and Efecto for character art and dither; Antlii and Constraint Systems for experimental graphics; Color4Bg for abstract animation loops; Repper for repeatable patterns; NodeBox for scalable generative artwork. Use original or authorized input media and check licenses/export constraints.

**Previous update:** 186 numbered resources and one unresolved earlier source link (https://t.co/DoLOPOKPtl). Seven new entries added, five existing resources cross-referenced; two existing entries enhanced with more specific URLs. Official public pages reviewed on 2026-12-25; Efecto and Constraint Systems had limited directly extractable content. No tools were installed, purchased or execution-tested.


## Agent design skills: diagrams, frontend presentations, interface craft and visual workflows

### 187 — Archify
- **Repository:** https://github.com/tt-a1i/archify
- **Category:** Agent skill for system architecture and interactive diagrams.
- **Description:** Converts product ideas, plans and codebase evidence into interactive visual explanations, system maps, workflows and architecture walkthroughs.
- **Use:** Document actual backend/frontend architecture and user journeys in greenfield planning, feature development and technical reviews. Verify depicted nodes, edges and data flows against source code and requirements; avoid invented topology.
- **Status:** Official repository reviewed; installation and rendering not tested.

### 188 — Diagram Design
- **Repository:** https://github.com/cathrynlavery/diagram-design
- **Website:** https://diagramdesign.dev/
- **Category:** Editorial diagram and data visualization agent skill.
- **Description:** Produces brand-adapted architecture maps, timelines, flowcharts, sequence diagrams, user journeys and chart formats using self-contained HTML/SVG. The original bookmark mentions 45 types; newer repository material lists 54, so treat the count as version-dependent.
- **Use:** Create original visual explanations for product specs, technical reports, research, onboarding, pitch decks and documentation; validate labels, data and connections.
- **Status:** Official author and repository metadata reviewed; exports not tested.

### 189 — AI Website Cloner Template
- **Repository:** https://github.com/JCodesMore/ai-website-cloner-template
- **Category:** Agent-assisted authorized website migration and frontend reference analysis.
- **Description:** Next.js/React template and agent workflow for rebuilding web experiences from a URL using browser inspection and verification.
- **Use:** Migrate a website the user owns or has explicit permission to reproduce, recover an authorized legacy frontend, or study transferable layout and interaction principles for an original design. For third-party proprietary websites, do not reproduce their exact visual interface, branding or protected assets; design a distinct experience instead.
- **Requirements:** Consult the current repository prerequisites, dependencies and asset rights; browser access may be required.
- **Status:** Repository README inspected; no cloning, code execution or asset extraction performed.

### 190 — Frontend Slides
- **Repository:** https://github.com/zarazhangrui/frontend-slides
- **Skill:** https://github.com/zarazhangrui/frontend-slides/blob/main/SKILL.md
- **Category:** Browser-native HTML presentation design skill.
- **Description:** Guides agents in authoring animated HTML presentations, including visual style exploration, fixed-aspect slide layouts and navigation; can work from existing PowerPoint material.
- **Use:** Create original web-based product pitches, hackathon decks, explainers and presentations. Check slide readability, format requirements, content accuracy, reduced motion and overflow.
- **Status:** Public skill and template inspected; no presentation generated or conversion tested.

### 191 — Jakub Krehel Interface Skills
- **Repository:** https://github.com/jakubkrehel/skills
- **Category:** Agent skill collection for UI design engineering and quality review.
- **Description:** Focused workflows for UI surfaces, motion, typography, color, accessibility, layout, interface copy, state testing and responsive auditing. Includes a comprehensive interface review skill.
- **Use:** Select relevant subskills for feature development, redesign or audit and polish; improve real interaction states and evaluate accessibility, typography, spacing and motion rather than adding arbitrary decoration.
- **Status:** Official repository and README reviewed; no skills installed or executed.

### 192 — Scroll World
- **Repository:** https://github.com/oso95/scroll-world
- **Category:** Cinematic scroll-driven website agent skill.
- **Description:** Guides an agent in assembling a continuous visual journey using connected generated camera clips and a scroll-scrubbing page engine.
- **Use:** Build original cinematic product stories and landing-page scenes using authorized artwork and generated clips; verify seam continuity, mobile performance, loading fallback and reduced-motion behavior. Check provider requirements, rights and generation costs before use.
- **Status:** Public repository and skill listing inspected; no generation, paid services or implementation tested.

### 193 — Google Stitch Skills
- **Repository:** https://github.com/google-labs-code/stitch-skills
- **MCP setup:** https://stitch.withgoogle.com/docs/mcp/setup
- **Category:** Google Stitch agent skills and design-to-frontend workflows.
- **Description:** A collection of agent skills structured for use with the Stitch MCP service, with support for design generation and development workflows in compatible coding agents.
- **Use:** Explore design directions, refine original interface concepts and integrate authorized design output with the project's existing components, tokens and functionality. Verify current MCP setup, permissions, provider terms and credential storage.
- **Status:** Official repository inspected; no MCP setup, credential entry or generation performed.

### Cross-references from the ten design skills (3)
- UI UX Pro Max (044) — https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- Taste Skill (040) — https://github.com/Leonxlnx/taste-skill
- Hallmark (042) — https://github.com/Nutlope/hallmark

**DoItWell selection guide:** Archify and Diagram Design for greenfield planning and technical documentation; Frontend Slides for launch and pitch deliverables; Jakub Krehel's collection for audit, redesign and feature polish; Scroll World and Stitch for original visual exploration and implementation; authorized website migration only for the cloner template. The source post's star ranking was not independently confirmed. The abbreviated URLs were resolved to matching repositories and are recorded without claiming the original post's exact links were independently inspected.

**Previous update (2026-12-25):** 193 numbered resources, seven new entries and three existing cross-references. Repositories and public documentation inspected; no new skills installed or executed.

## Billing & Monetization Infrastructure

### 194 — Senly
- **Website:** https://senly.dev
- **Repository:** https://github.com/selemondev/senly
- **Documentation:** https://senly.dev/docs
- **UI / Studio / CLI:** https://senly.dev/ui · https://senly.dev/studio · https://senly.dev/cli
- **Category:** Open-source programmable TypeScript billing infrastructure and billing UI; not an agent skill.
- **License:** MIT (repository README and npm package metadata).
- **Description:** Framework-agnostic, self-hostable billing primitives for subscriptions, usage-based billing, extensible payment providers and application-owned billing data. The project advertises mobile-money, stablecoin and x402 integrations, customizable UI, and developer tooling.
- **Use cases:** SaaS and AI monetization, subscription products, fintech pricing and billing settings, usage meters, invoices, entitlements, payment flows and billing dashboards. Also useful as a reference for billing UI architecture and developer experience.
- **On-demand access:** Read the official docs and examples first. The npm registry lists `@senlys/core`, `@senlys/react` and `@senlys/vue`; the exact package installation depends on the project's stack and chosen features. Verify current versions, beta maturity and integration instructions before installing anything. Prefer the package manager over cloning the full repository. Keep payment credentials server-side; test only with safe sandbox data.
- **Limitations:** The beta package listing and provider claims are not evidence of production readiness, Ghana mobile-money compatibility, compliance or automatic tax/invoicing support. Verify country, currencies, provider permissions, security, webhooks, failure/reconciliation paths and applicable requirements for the intended product.
- **Verification (2026-12-26):** Official GitHub README retrieved; npm metadata found for core, React and Vue packages. Website could not be retrieved by web search at the time. No package installation, provider integration or payment execution tested.

**Current directory total:** 194 numbered resources and one unresolved earlier source link (https://t.co/DoLOPOKPtl). Senly added on 2026-12-26; no implementation or installation performed.
