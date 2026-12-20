# Implementation and Quality Gates

## Preflight
Before editing:
- Confirm repository, branch, HEAD, and working-tree state.
- Read current implementation and existing project plans.
- Identify all scripts, inline handlers, selectors, storage keys, endpoints, and iframe attributes relevant to the target.
- Record protected contracts and current behavior.
- Do not overwrite or reformat unrelated code.

## Change strategy
- Prefer scoped, semantic HTML and maintainable CSS.
- Avoid adding frameworks, build tooling, or dependencies unless justified and approved.
- Keep CSS tokens centralized.
- Avoid duplicated override layers; consolidate obsolete styles when safe.
- Do not change business logic during a visual-only task.
- If functional changes become necessary, separate them and explain why before implementation.
- Keep all user-visible controls functional; do not create decorative fake controls.

## Regression checks
Verify, as applicable:
- Create room and join room.
- Validation and password behavior.
- Room data persistence and copy/share.
- Loading, success, error, retry, and timeout states.
- Iframe URL, permissions, and fullscreen behavior.
- Camera/microphone permission delegation remains unchanged.
- Navigation and help links.
- No console errors or unhandled promise rejections.
- No horizontal overflow at required viewports.

## Visual QA evidence
A valid visual QA report requires actual rendered screenshots. For each screenshot record:
- URL/route and state
- viewport dimensions and device scale factor
- browser/environment
- screenshot path
- what was inspected

Capture desktop and mobile, plus relevant states (default, form, validation, room-created, loading/error, active call when accessible). Compare against the selected approved design reference at the same viewport and state.

If browser capture or cross-origin call inspection is unavailable, state the blocker and mark that portion unverified. Never claim visual QA passed from source code alone.

## Severity
- P0: core task blocked, severe accessibility failure, or broken layout.
- P1: major usability regression or clear visual mismatch in a primary flow.
- P2: moderate responsive, hierarchy, or state inconsistency.
- P3: minor refinement.

## Acceptance
- No unapproved behavior/API/iframe contract changes.
- No P0/P1 findings.
- P2 findings fixed or explicitly accepted with rationale.
- RTL and keyboard checks complete.
- Reduced-motion behavior present.
- Browser evidence exists for claims of visual verification.
- Tests and manual checks are reported accurately.
- Final report lists remaining limitations and exact changed files.
