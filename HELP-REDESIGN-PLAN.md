# Help Center Redesign — Implementation Plan

## Scope
- Update `help.html` only for the public-facing guide experience.
- Keep this implementation on `fix/media-permission-flow`.
- Do not modify `index.html`, deployment workflows, DNS, or production routing.
- Do not merge or deploy as part of this task.

## Baseline
- Branch: `fix/media-permission-flow`
- Base lineage: `Gpt-design` plus the media-permission-flow commits.
- Existing guide mixed documentation with a second, stale call application implementation.
- The old guide JavaScript called `getUserMedia()` before opening the embedded call service, conflicting with the current permission-flow fix.
- The old script referenced `#loadingOverlay`, which was not present in the document.
- The old header CSS declared both `display:none` and `display:flex`, making the intended initial hidden state ineffective.

## Implementation
1. Replace the mixed guide/application page with a focused, semantic Help Center.
2. Add a responsive hero, quick-start paths for hosts and participants, and a sticky in-page contents rail that degrades cleanly on mobile.
3. Document camera/microphone permission in the correct order: open/join the call, respond to the browser's permission prompt inside the embedded service, and recover blocked permissions through browser/site settings.
4. Add practical troubleshooting for permission denial, unavailable/busy devices, room ID/password issues, and connection/load failures.
5. Add native `details/summary` FAQs, clear call-to-action links, keyboard focus styles, reduced-motion support, and mobile layouts.
6. Remove obsolete application forms, duplicate call UI, inline event handlers, and stale `getUserMedia()` preflight code from the guide.

## Validation
- Confirm all in-page navigation targets exist and IDs are unique.
- Confirm no stale `getUserMedia()`, `checkMediaAccess()`, or `loadingOverlay` references remain.
- Confirm the page has one H1, descriptive metadata, canonical URL, semantic landmarks, and responsive breakpoints.
- Inspect the final diff and branch comparison.
- Browser/device testing of actual camera and microphone permissions remains a manual acceptance test; this change does not claim to grant device permissions or inspect cross-origin iframe state.

## Acceptance criteria
- The guide is documentation-only and does not attempt to initiate media capture.
- Instructions match the deferred permission flow in `fix/media-permission-flow/index.html`.
- Host and participant journeys are independently understandable.
- Mobile navigation, anchors, FAQs, and external actions are usable by keyboard and touch.
- No merge or deployment occurs without a separate explicit request.
