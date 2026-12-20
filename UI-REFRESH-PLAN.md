# RemoteVM Call — Premium UI Refresh Plan

## Scope and guardrails

Target branch: `Gpt-design`  
Baseline: `main` at `0f866d3f599452e8d63ca0f6fbfb6d2fef79425d`  
Product: RemoteVM Call — Persian RTL web application at `call.remotevm.ir`.

This work is a presentation-layer refresh only. Preserve the existing static-site structure and all application behavior. No framework migration, bundler, dependency, API, backend, or deployment changes.

### Protected behavior (must remain unchanged)
- JavaScript functions, event handlers, and call lifecycle.
- `SERVER_URL`, API requests, room creation/joining, IDs, passwords, and validation rules.
- LocalStorage keys and serialized data structures.
- Media permission requests and stream handling.
- Iframe source construction, permissions, query parameters, and fullscreen behavior.
- Existing routes, navigation destinations, and page content semantics.

Allowed changes: CSS variables/rules, responsive presentation rules, focus/hover states, and viewport accessibility metadata. HTML/JS structure is not to be refactored.

## Design direction

Premium dark SaaS interface with deep navy surfaces, restrained electric-blue/cyan accents, layered depth, consistent 12–24px radii, subtle borders, readable Persian typography, and restrained micro-interactions. Maintain RTL direction and the existing RemoteVM identity.

## Implementation plan

### P1 — Main entry and room forms (`index.html`)
- Establish a cohesive dark visual foundation and surface hierarchy.
- Upgrade login card, title/icon treatment, and action-selection cards.
- Improve form labels, input dimensions, focus rings, password control, accordions, and feedback surfaces.
- Refine primary/secondary/success/danger buttons and copy controls.
- Improve header and side-menu surfaces without changing their positioning logic or handlers.
- Improve video viewport containment and available-height behavior without changing iframe attributes or source.
- Add mobile breakpoints for compact header, cards, and video viewport.

### P2 — Help page (`help.html`)
- Upgrade guide container, title hierarchy, feature cards, role cards, and section dividers.
- Improve mobile spacing and single-column behavior.
- Preserve all guide text, links, and existing scripts.

### P3 — Not-found page (`404.html`)
- Align error surface, icon container, typography, and navigation buttons with the shared visual language.
- Remove continuous icon shaking; respect reduced-motion preferences.
- Preserve all existing destinations and copy.

### P4 — Accessibility and responsive quality
- Provide visible keyboard focus indicators.
- Respect `prefers-reduced-motion`.
- Restore user zoom by removing the restrictive `user-scalable=no` viewport setting.
- Keep touch targets and text readable at narrow widths.
- Avoid horizontal overflow and preserve RTL layout.

## Verification checklist

- [ ] Compare changed files against baseline; confirm no JavaScript logic or inline event-handler changes.
- [ ] Confirm `SERVER_URL`, iframe permissions, and iframe construction are unchanged.
- [ ] Confirm LocalStorage keys and room data shape are unchanged.
- [ ] Validate create-room and join-room visual states.
- [ ] Validate success, loading, error, toast, and previous-room states.
- [ ] Validate active-call header, side menu, and video iframe sizing.
- [ ] Check help and 404 links and navigation.
- [ ] Check 360px, 390px, 768px, 1024px, and desktop widths.
- [ ] Check keyboard focus, browser zoom, and reduced-motion behavior.
- [ ] Run available repository checks; perform browser regression on the deployed preview before merging.

## Current implementation note

The first presentation-only CSS layer has been added to all three HTML pages. This is a first pass, not a claim of completed browser QA. The application behavior has intentionally not been refactored. Verify the checklist above before merging to `main`.
