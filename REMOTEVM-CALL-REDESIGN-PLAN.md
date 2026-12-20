# RemoteVM Call — Product Redesign Plan

## Status

**Stage:** Design foundation created; product audit and concept selection pending.  
**Implementation:** Not started.  
**Base:** `fix/media-permission-flow` at `5d1da0d1d59e9494173910851d012407868c08f8`.  
**Working branch:** `design/remotevm-video-call-system`.

## Objective

Replace the generic, decoration-led UI with a deliberate video-communication experience. Improve task clarity, confidence, accessibility, and responsive behavior while preserving the existing room, API, iframe, and media-permission contracts.

## Stage 0 — Design foundation (completed in this commit)

- Added `.agents/skills/remotevm-video-call-design/SKILL.md`.
- Added product UX, visual-system, accessibility, and implementation/QA references.
- Established anti-patterns, protected contracts, and definition of done.

## Stage 1 — Evidence-based product audit (next)

Inspect `index.html`, `help.html`, and `404.html` in full. Map all existing states and event handlers. Where browser tooling is available, capture real screenshots at desktop and mobile widths. Record:
- UX friction and information hierarchy
- Visual inconsistencies and duplicated CSS
- Typography, spacing, and iconography
- Responsive and RTL risks
- Accessibility gaps
- Functional contracts that must not change

Do not claim screenshot-based audit without screenshots. Source-only findings must be labelled as source inspection.

## Stage 2 — Three design directions (before implementation)

Prepare three materially different concepts:
1. **Quiet Utility:** minimal, bright-neutral or balanced surfaces, task-first composition, low visual noise.
2. **Studio Call:** media-led, editorial layout with strong typographic identity and a compact control system.
3. **RemoteVM Signature:** a distinctive brand-led composition using verified RemoteVM assets and restrained signature accents.

For each, define entry screen, form treatment, room details, active-call shell, mobile adaptation, typography approach, palette rationale, strengths, risks, and implementation complexity. Do not implement page UI before the user selects a direction.

## Stage 3 — Selected design system

After selection:
- Verify brand assets and available font/icon resources.
- Define tokens, type scale, spacing, component states, responsive rules, and accessibility requirements.
- Create a concise visual specification and acceptance checklist.
- Obtain approval if a material trade-off remains unresolved.

## Stage 4 — Implementation

Implement the selected direction in controlled page-level slices:
1. Shared foundation and entry/room states in `index.html`.
2. Help page visual and information architecture in `help.html`.
3. 404 recovery page in `404.html`.

Preserve the protected contracts listed in the repository skill. Do not add a framework or dependencies without a concrete need.

## Stage 5 — QA and handoff

- Run repository checks available in the project.
- Verify functional contracts against the base branch.
- Capture desktop/mobile screenshots and key interaction states.
- Test keyboard focus, contrast, zoom, RTL, and reduced motion.
- Fix P0/P1/P2 findings.
- Write a final QA report with evidence and limitations.
- Do not merge to `main` or deploy production without separate authorization.

## Initial source-inspection observations

The existing `UI-REFRESH-PLAN.md` describes a presentation-only pass built around a dark SaaS palette, gradients, layered surfaces, and rounded cards. The current `index.html` source shows repeated generic card/button treatments and a gradient-based dark foundation. The 404 source contains an earlier style layer followed by another override layer, indicating accumulated CSS rather than a consolidated system. These are source observations, not browser screenshot findings.

The existing permission-flow plan documents an important functional correction: the parent page must not block room entry on its own `getUserMedia()` preflight; the embedded call service owns its media permission UX. That behavior is protected during the redesign.

## Exit criteria for this stage

The skill foundation is ready for reuse. The next deliverable is the full audit plus three detailed design concepts. No visual implementation should begin until one concept is selected.


## Design direction decision and implementation update

- Approved direction: **B + C — Studio Call composition with RemoteVM brand identity**.
- Implementation branch: `design/remotevm-video-call-system`.
- Source updates: `index.html`, `help.html`, and `404.html`.
- Design tokens and protected behavior: `REMOTEVM-CALL-DESIGN-SYSTEM.md`.
- No production deploy or merge to `main` performed.
- Visual QA remains pending until browser-rendered desktop/mobile screenshots and interaction checks are available.
