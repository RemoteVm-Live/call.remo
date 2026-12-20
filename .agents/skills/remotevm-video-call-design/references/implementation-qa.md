# Implementation and Quality Gates

## Preflight and preservation
- Confirm repository, branch, HEAD, and working-tree state before editing.
- Read the current implementation, skill, design docs, and relevant history.
- Inventory handlers, selectors, storage keys, endpoints, iframe attributes, permissions, routes, and state transitions.
- Record protected contracts and baseline behavior.
- Preserve unrelated, ignored, and local files. Do not reformat unrelated code.

## Design quality gates
Before implementation, attach:
- evidence ledger (actual assets, fonts, tokens, components, content, states)
- user journey and source-backed audit findings
- product-specific visual thesis
- desktop and mobile composition maps
- token/type/layout specification
- anti-slop checklist with PASS/FLAG and evidence for every applicable item
- explicit rationale for any technique that resembles a known AI-default pattern

Reject proposals that could be transferred to an unrelated SaaS product by changing only the logo and accent color.

## Implementation
- Prefer scoped semantic HTML and maintainable CSS.
- Avoid frameworks, build tooling, and dependencies unless justified and approved.
- Keep semantic tokens centralized and grounded in existing assets/styles.
- Do not change business logic during visual-only tasks.
- Do not create decorative fake controls or visual-only states.
- Preserve RTL/LTR behavior and Persian text legibility.

## Regression checks
Verify as applicable:
- create room and join room
- validation, password visibility, and persistence
- room data copy/share
- loading, success, error, retry, and timeout states
- iframe URL, permissions, and fullscreen behavior
- camera/microphone permission delegation and recovery
- navigation and help links
- console errors and unhandled promise rejections
- horizontal overflow at target viewports

## Rendered visual QA
A valid visual QA report requires real browser screenshots. Capture desktop and mobile, plus relevant states (default, form, validation, room-created, loading/error, and active call when accessible).

For every capture record:
- URL/route and state
- viewport dimensions and device scale factor
- browser/environment
- screenshot path or artifact reference
- exact aspects inspected and findings

Run a maximum of three focused critique/fix/re-render cycles. Compare screenshots against the approved composition and real product content, not against vague adjectives. Inspect alignment, hierarchy, density, typography, line wrapping, clipping, focus, contrast, and responsive behavior.

If browser capture or cross-origin call inspection is unavailable, mark the relevant item UNVERIFIED and state the blocker. Source code, passing tests, and unchanged JavaScript are not visual evidence.

## Severity and release gate
- P0: core task blocked, deceptive state, severe accessibility failure, or broken layout.
- P1: major usability regression or clear mismatch in a primary flow.
- P2: moderate hierarchy, responsive, or state inconsistency.
- P3: minor refinement.

No P0/P1 findings may remain for acceptance. P2 findings must be fixed or explicitly accepted with rationale. Never claim visual acceptance when any critical viewport/state remains unverified.
