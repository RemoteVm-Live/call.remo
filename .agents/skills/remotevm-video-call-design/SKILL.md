---
name: remotevm-video-call-design
description: Mandatory product-design workflow for any RemoteVM Call UX, UI, visual-system, responsive, accessibility, or interaction change. Prevent generic AI-generated design through evidence-based art direction, grounded implementation, and rendered visual critique.
---

# RemoteVM Call — Product Design Skill

## Mission

Design a recognizable, trustworthy video-communication product for the real RemoteVM Call user journey. The interface must be specific to this product, its audience, its Persian/RTL context, its actual capabilities, and its existing brand ecosystem. A visually polished but generic SaaS template is a failed result.

This skill governs design work in this repository. It does not authorize changes to call behavior, APIs, iframe permissions, media handling, or deployment configuration unless the user explicitly requests them.

## Mandatory source loading

Before any substantial design or UI implementation, read:

1. `references/product-ux.md`
2. `references/visual-system.md`
3. `references/accessibility.md`
4. `references/implementation-qa.md`
5. `../../skill-sources/README.md`
6. `../../skill-sources/anthropic-frontend-design/SKILL.md`
7. `../../skill-sources/design-slop/SKILL.md`
8. `../../skill-sources/design-slop/references/slop-patterns.md`
9. `../../skill-sources/design-slop/references/before-after-examples.md`
10. `../../skill-sources/ux-ui-skills/anti-slop-audit/SKILL.md`
11. `../../skill-sources/ux-ui-skills/grounding-before-designing/SKILL.md`

Project-specific rules in this skill and the repository's verified design system take precedence over generic upstream recommendations. Upstream files are reference snapshots, not additional independent authorities.

## Non-negotiable workflow

### Phase 0 — Preflight and protection

- Confirm repository, branch, HEAD, working-tree state, and deployment status.
- Identify the exact target page/component and user task.
- Read the current implementation and relevant history/docs before proposing a redesign.
- Inventory functional contracts: handlers, selectors, storage keys, API routes, iframe attributes, permissions, navigation, and state transitions.
- Record what must not change.
- Do not overwrite unrelated or ignored/local files. Do not silently broaden scope.

### Phase 1 — Ground the design in the real product

Inspect the actual repository and deployed brand ecosystem where accessible:

- Real RemoteVM logo/wordmark and visual assets; never redraw or invent a mark.
- Existing font files and actual font-loading behavior.
- Existing CSS tokens, icon sets, components, spacing, breakpoints, and interaction patterns.
- Actual product copy, room flow, call states, errors, and media-permission boundaries.
- Realistic Persian text, mixed RTL/LTR values, room IDs, URLs, and long labels.

Create a short evidence ledger with file paths or URLs for every non-obvious design input. Do not invent tokens, assets, components, user states, metrics, or product capabilities. If a required design primitive is absent, either use a verified existing primitive or stop and record the proposed new primitive as an explicit decision.

### Phase 2 — Experience audit before visual treatment

Map the user journey from landing to creating/joining a room and entering a call. Include:
- first-time and returning user paths
- validation and password states
- loading, success, timeout, failure, retry and recovery
- camera/microphone permission denial and recovery
- narrow/mobile and landscape call behavior
- keyboard and assistive-technology paths

Audit the existing experience with evidence. Each finding must state: severity, exact element/state, observed evidence, user impact, proposed correction, and verification method. Separate source-code observations from browser-observed facts.

Do not begin by adding visual effects or replacing the color palette. First identify structural, hierarchy, content, and flow problems.

### Phase 3 — Art direction, not template selection

Before writing code, define a product-specific visual thesis in 2–4 sentences. It must explain:
- what makes RemoteVM Call visually recognizable
- what visual element carries the strongest product identity
- how the composition serves the call task
- what is intentionally excluded

Then produce a compact design proposal containing:
- one primary composition and, when the direction is not already approved, at least two genuinely different alternatives
- desktop and mobile wireframes with alignment and relative proportions
- typography roles and measured type scale
- verified semantic color and surface tokens
- spacing, density, radius, border, icon, and motion rules
- real content examples and key UI states

Do not treat a moodboard adjective (modern, premium, editorial, cinematic, minimal) as a design specification. Convert every adjective into observable decisions.

Avoid defaulting to:
- repeated rounded-card grids or nested panels
- centered-everything layouts without a content reason
- generic dark SaaS chrome, gradient hero treatments, glow, glass, blur, or oversized shadows
- arbitrary accent colors, decorative labels, fake metrics, fabricated testimonials, or invented product data
- uniform pill buttons, meaningless status dots, emoji icons, and mixed icon families
- all-caps eyebrows, arbitrary monospace labels, decorative numbering, or generic metadata strings
- animation on every element, scroll effects without a user purpose, and hover-only interactions
- oversized marketing headlines that push the task below the fold

These are diagnostic warnings, not a ban on every individual technique. A technique may be used only when the brief, brand evidence, and actual function justify it. Record the justification.

### Phase 4 — Anti-slop gate before implementation

Run the anti-slop checklist against the proposed composition and the existing page. For each applicable category, report PASS or FLAG with a concrete example:
1. Framework-default or template-default appearance
2. Weak or absent visual hierarchy
3. Repetitive alignment/layout without content rationale
4. Unrealistic or placeholder content
5. Missing product states
6. Hover-only interaction
7. Spacing outside the verified project scale
8. Invented tokens, components, classes, or data
9. Generic marketing copy or vague task labels
10. Missing pending/loading feedback for asynchronous actions
11. Inconsistent interaction patterns between equivalent controls

Also inspect surfaces, typography, color/effects, iconography, motion, responsive composition, accessibility, and maintainability using the Design Slop source catalogue.

A finding must quote or identify the actual offending element. Do not manufacture findings to appear thorough. For every FLAG, state what to remove, the smallest structural replacement, and how to verify it. If the direction still resembles a reusable template with only the logo and colors swapped, reject it and revise the composition before coding.

### Phase 5 — Approval boundary

When the user has not selected a visual direction, show materially different proposals and wait for selection before implementation. When the user has already approved a direction (such as the existing B+C decision), do not ask them to repeat it; refine it into measurable layout and component decisions.

Do not treat approval of a direction as approval for unrelated functional changes, deployment, or merging.

### Phase 6 — Controlled implementation

- Use verified tokens, assets, components, and data only.
- Preserve semantic HTML, accessible names, visible labels, focus states, and keyboard operation.
- Keep RTL/LTR boundaries deliberate; identifiers, URLs, and room codes must remain readable.
- Prefer composition, typography, spacing, and information hierarchy over decorative effects.
- Do not add dependencies or frameworks without a concrete need and approval.
- Keep visual-only work separate from business-logic changes.
- Do not create fake or nonfunctional controls to improve a screenshot.
- Preserve the protected contracts listed below.

### Phase 7 — Rendered visual critique loop

Source inspection is not visual QA. When browser tooling is available:
1. Run the page in a real browser.
2. Capture screenshots at the required viewports and meaningful states.
3. Inspect the screenshots against the approved design proposal and actual content.
4. Record specific mismatches in hierarchy, alignment, density, typography, clipping, contrast, and responsive behavior.
5. Fix the highest-impact mismatches.
6. Re-render and inspect again.

Repeat for up to three focused critique cycles. If the result still fails the anti-slop gate, do not claim completion; report the remaining blockers and ask for a design decision if needed.

If browser rendering is unavailable, do not claim screenshot QA, visual polish, or visual acceptance. Provide the exact unverified checklist and mark visual QA as UNVERIFIED.

### Phase 8 — Acceptance report

The final report must distinguish:
- source-level checks
- automated tests
- manual interaction checks
- browser-rendered visual checks
- inaccessible or unverified states

List exact changed files, functional contracts preserved, anti-slop checklist results, screenshot evidence, remaining defects, and whether deployment occurred. Never equate a successful build or unchanged JavaScript with a visually successful design.

## RemoteVM Call product principles

- The call and participant media are the product; page chrome must recede during an active call.
- Create/join is the primary entry task; keep it immediately understandable.
- Do not imply camera, microphone, network, or participant state unless the parent page can actually observe it.
- Treat permission denial and recovery as first-class user journeys.
- Mobile is a first-class call experience, not a compressed desktop layout.
- Persian legibility, RTL composition, mixed-direction strings, and touch ergonomics are core requirements.
- Brand character must come from verified RemoteVM assets and deliberate product-specific composition, not effects.

## Protected functional contracts

Unless the user explicitly authorizes functional changes, preserve:
- room creation/joining semantics, identifiers, validation, password handling, and persistence
- API endpoints, request/response shapes, and `SERVER_URL`
- iframe origin, URL construction, query parameters, permissions policy, and fullscreen behavior
- camera/microphone permission delegation and media-permission recovery flow
- event handlers, call lifecycle, retry/timeout behavior, cleanup, and keyboard shortcuts
- navigation destinations, public routes, and user-facing content meaning

Do not infer that cross-origin iframe media state is observable by the parent document.

## Definition of done

A UI change is accepted only when:
- product context and design inputs are evidenced
- composition is specific to RemoteVM Call, not a generic template
- applicable anti-slop checks have explicit verdicts
- real content and key product states are covered
- RTL, narrow viewports, keyboard, focus, contrast, and reduced motion are checked
- protected behavior is regression-checked
- browser screenshots exist for every state claimed as visually verified
- unverified items and limitations are explicit
