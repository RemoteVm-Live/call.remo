# Visual System: RemoteVM Call

## Design direction

Build a recognizable communication product with a restrained, editorial interface. Use typography, alignment, proportion, and purposeful contrast as the primary design tools. Do not default to a generic dark SaaS aesthetic.

The final palette and typography must be selected after inspecting existing RemoteVM brand assets and the actual rendered pages. Do not invent brand colors or claim brand compliance without evidence.

## Visual hierarchy

1. Primary task or live video.
2. Primary action and essential controls.
3. Supporting explanation and secondary actions.
4. Metadata and tertiary navigation.

Use whitespace and alignment to group related information. Do not put every group in a bordered container.

## Tokens

Define semantic CSS custom properties before component styling. Required token families:
- Surfaces: page, raised, inset, overlay.
- Text: primary, secondary, muted, inverse.
- Border: subtle, default, strong, focus.
- Actions: primary, secondary, destructive, success.
- Status: connecting, connected, warning, error, unavailable.
- Spacing: a consistent scale with documented values.
- Radius: small, control, surface, media.
- Elevation: restrained levels only where layering needs explanation.
- Motion: duration and easing tokens with reduced-motion overrides.

Do not use raw hex values repeatedly across components. Semantic tokens must describe purpose, not just hue.

## Typography

- Inspect the actual font assets and network loading before selecting a family.
- Use a Persian-capable typeface with appropriate numerals, punctuation, and readable small sizes.
- Establish a compact type scale for display, page title, section title, body, label, and metadata.
- Avoid using bold for every heading and label.
- Set line-height for Persian text deliberately; prevent clipped diacritics and cramped forms.
- Use tabular numerals for room codes where supported.
- Test long Persian labels, mixed Latin/Persian strings, URLs, and room IDs.

## Composition

- Prefer one strong page composition over many nested panels.
- Entry page: clear title and task choice, compact form, minimal supporting explanation.
- Room details: align labels and values; visually distinguish copyable data without excessive boxes.
- Call: video-first, stable control dock, no decorative dashboard furniture.
- Help: readable article structure, meaningful navigation, restrained diagrams or lists.
- 404: concise recovery path and clear return action.

## Iconography

- Use one consistent, licensed icon family already present or intentionally selected.
- Use icons to reinforce labels, not replace labels for unfamiliar actions.
- Avoid mixing emoji, Font Awesome, custom inline SVGs, and unrelated icon styles.
- Do not generate a logo or redraw the RemoteVM mark without an approved source asset.
- Keep icon stroke/weight and optical size consistent.

## Motion

Motion must communicate state or preserve continuity:
- Short transitions for mode changes and control feedback.
- Progress indication for real waiting states.
- No perpetual movement to decorate a static page.
- Respect `prefers-reduced-motion`.
- Avoid layout shifts caused by animated dimensions.

## Responsive composition

Document breakpoints based on layout failure points, not device brand names. Test at least:
- 320–360 CSS px narrow phones
- 390–430 CSS px common phones
- 768 CSS px tablet portrait
- 1024 CSS px compact desktop/tablet landscape
- 1280+ CSS px desktop

Test portrait and landscape for the call surface. Keep controls reachable without obscuring media. Avoid horizontal overflow and accidental fixed-height clipping.
