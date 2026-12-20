# Accessibility Standard

Target WCAG 2.2 AA for the parent-page experience. This is a target and test checklist, not a claim of certification. Cross-origin embedded content must be assessed separately where direct inspection is unavailable.

## Semantics and structure
- Use native buttons for actions and anchors for navigation.
- Associate every input with a persistent visible label.
- Maintain logical heading order and landmarks.
- Use status/live regions for asynchronous feedback where appropriate.
- Give icon-only controls accessible names and meaningful state descriptions.
- Do not communicate status by color alone.

## Keyboard and focus
- All primary actions must be keyboard operable.
- Focus order must follow visual and task order.
- Use a clearly visible `:focus-visible` treatment.
- Do not remove outlines without a stronger replacement.
- When switching create/join modes, move or retain focus intentionally.
- Do not trap focus in non-modal UI.
- Ensure sticky/fixed elements do not obscure focused controls.

## Contrast and sizing
- Meet WCAG AA text contrast (4.5:1 for normal text; 3:1 for large text) and non-text contrast requirements.
- Do not rely on low-opacity text over variable video imagery.
- Provide adequate touch target size and spacing; aim for 44×44 CSS px where practical.
- Support browser zoom and text resizing without clipping or loss of functionality.

## Motion and sensory access
- Respect `prefers-reduced-motion: reduce`.
- Do not use flashing or continuous decorative animation.
- Pair visual feedback with text or accessible announcements.
- Avoid relying on sound-only alerts.

## Forms and errors
- Identify errors in text and associate them with the relevant input.
- Preserve values after recoverable errors.
- Explain how to fix an error.
- Announce important asynchronous results to assistive technology.
- Do not rely on placeholder text as the only instruction.

## Responsive and language
- Preserve `lang="fa"` and `dir="rtl"` where appropriate.
- Use logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) instead of hard-coded left/right when possible.
- Test mixed-direction values such as URLs, room IDs, and Latin technical terms.
- Ensure browser zoom and narrow widths do not hide controls.

## Verification
Record the method and evidence for each check. Automated tools can identify some issues but do not replace keyboard, zoom, contrast, and assistive-technology review. Do not claim full WCAG conformance based only on screenshots or automated scans.
