# RemoteVM Call — Initial Design Audit

## Audit scope and evidence level

Branch reviewed: `design/remotevm-video-call-system`  
Baseline: `fix/media-permission-flow` at `5d1da0d1d59e9494173910851d012407868c08f8`.

This is a **source-code and document audit**, not a screenshot-based browser audit. No browser-rendered screenshots were available in this run. Findings below are grounded in the HTML/CSS/JavaScript source structure and existing project documentation. Visual appearance, actual overflow, focus behavior, and runtime state transitions still require browser verification.

## Product structure observed

### `index.html`
- Single-page entry and call shell.
- Create and join flows, previous-room lists, room-success details, copy controls, side menu, toast, timer, loading overlay, iframe container.
- 25+ named JavaScript functions including event initialization, storage, create/join, failure recovery, iframe reset, leave, clipboard, keyboard shortcuts, and timer.
- One large inline style block (~309 CSS rule blocks by simple source scan) and inline event-handler attributes.
- Existing dark theme tokens and a subsequent “Premium UI Refresh” override layer.
- Existing mobile breakpoint collapses the create/join action grid to one column.

### `help.html`
- Structured guide with quick start, host, participant, permission, call-room, troubleshooting, and FAQ sections.
- One inline style block and no application JavaScript detected in source scan.
- Content already explains the updated permission ownership boundary; preserve that technical accuracy.

### `404.html`
- Small static recovery page with its own style and script blocks.
- Source contains an original style system followed by a second presentation override layer.
- Branding and navigation need confirmation against the actual Call product; the current source includes “RemoteVM Class” labels and a Class destination, which may be a cross-product mismatch.

## Findings

### P1 — Entry UI relies on generic card-first composition
**Evidence:** `index.html` uses a centered `.login-card`, a two-column `.action-buttons` grid, bordered `.action-btn` blocks, and repeated dark surfaces. The refresh plan explicitly reinforces a dark SaaS direction.  
**Impact:** The product reads as a generic dashboard/form rather than a purpose-built communication tool. The create/join decision should be the clearest task, not one more card inside a card.  
**Recommendation:** Recompose the entry screen around a clear task hierarchy and a more distinctive typographic/layout system. Avoid adding more nested containers.

### P1 — Call stage sizing needs a deliberate video-first specification
**Evidence:** `.video-container` and `.video-iframe` both use 90% width/height, with absolute iframe positioning and an aspect ratio on the container.  
**Impact:** Percentage sizing plus an aspect-ratio constraint can create unused margins or unexpected sizing depending on parent dimensions. The current source alone does not prove a runtime defect, but it does not express a clear full-stage layout contract.  
**Recommendation:** Inspect actual call viewport states and define the stage geometry for desktop, portrait mobile, and landscape mobile. Preserve iframe URL and permission attributes.

### P1 — CSS has accumulated presentation layers
**Evidence:** `index.html` includes base variables/rules followed by a “Premium UI Refresh” override section. `404.html` similarly has a base style section plus a second override block.  
**Impact:** Cascade order becomes the hidden design system. Later changes are harder to reason about and can leave contradictory declarations.  
**Recommendation:** During approved implementation, consolidate tokens and component rules into one coherent source of truth. Do not perform a broad CSS rewrite before mapping selectors and behavior dependencies.

### P2 — Visual tokens are generic and weakly semantic
**Evidence:** Common primary/secondary blues, cyan info, dark navy surfaces, and generic success/warning/danger tokens dominate the source.  
**Impact:** The palette communicates a familiar SaaS template rather than a distinctive RemoteVM Call identity.  
**Recommendation:** Audit existing RemoteVM brand assets first, then define a restrained semantic palette with clear status colors and contrast targets.

### P2 — Entry forms need a task/state review, not only styling
**Evidence:** Source exposes separate create/join forms, previous-room accordions, password visibility controls, mini-preview elements, success details, and validation message elements.  
**Impact:** Many states exist, but the current design plan focuses primarily on component polish. Without a state map, visual changes risk overlooking error recovery, keyboard focus, and mobile density.  
**Recommendation:** Map all states and transitions before redesigning the form composition. Preserve input values and existing validation semantics.

### P2 — 404 product identity may be inconsistent
**Evidence:** The current 404 title and visible brand strings identify “RemoteVM Class”; a primary link points to `class.remotevm.ir`.  
**Impact:** A visitor on the Call product may be sent to a different product.  
**Recommendation:** Confirm the intended Call recovery destinations before changing copy or links. Do not silently replace destinations without product-owner confirmation.

### P2 — Accessibility needs explicit acceptance checks
**Evidence:** The source has controls and form errors, but source inspection cannot establish accessible names, live announcements, contrast, keyboard focus order, or target sizes for every state.  
**Impact:** Visual refreshes can preserve or introduce keyboard and screen-reader barriers.  
**Recommendation:** Verify semantic labels, focus management, live feedback, contrast, zoom, touch targets, and reduced motion in the rendered experience.

## Protected behavior inventory

The source exposes these behavior families that must be regression-checked:
- Event listener initialization and keyboard shortcuts.
- Local storage read/write and previous-room population.
- Create/join validation and room generation.
- Password visibility and input restrictions.
- Room success state and copy-to-clipboard fallback.
- Iframe navigation, load/error handling, timeout, retry/reset, and cleanup.
- Side menu, room details, leave action, and call timer.
- Media-permission delegation described in `MEDIA-PERMISSION-FLOW-PLAN.md`.

## Verification still required

- Browser screenshots of initial, create, join, validation, success, loading, failure, and active-call states.
- Actual iframe sizing at desktop/mobile portrait/mobile landscape.
- Keyboard-only flow and focus visibility.
- Contrast and zoom checks.
- Reduced-motion behavior.
- Confirmation of 404 destinations and brand identity.

## Audit conclusion

The most valuable redesign is not a palette swap. It is a product-level re-composition: simplify the entry task, make the call surface media-first, consolidate the accumulated CSS, and make every visible state honest and recoverable. The next step is selecting a visual direction before UI implementation.
