# RemoteVM Call — Selected Design System

**Selected direction:** B + C — Studio Call composition with RemoteVM brand character.
**Branch:** `design/remotevm-video-call-system`
**Scope:** Entry, active-call shell, help center, and not-found recovery page.
**Design status:** Source implementation updated; browser-rendered visual QA remains pending.

## Design intent

RemoteVM Call should behave like a focused communication product. The entry flow is editorial and task-led; the active call gives the video surface the largest uninterrupted area; supporting pages use the same typographic and color language without becoming marketing pages.

The Studio Call direction supplies hierarchy, restrained composition, and video-first prioritization. RemoteVM brand cues are drawn from the current `about.remotevm.ir` source: near-black navy, cyan, mint, and violet accents, plus Vazirmatn typography. The logo itself is not recreated; the existing RemoteVM wordmark and icon treatment remain text/icon based.

## Brand tokens

| Token | Value | Role |
|---|---|---|
| Page background | `#050a11` | Main canvas |
| Surface | `#0b1722` | Primary panel |
| Raised surface | `#10212d` | Hover / elevated regions |
| Inset surface | `#07121b` | Inputs and recessed controls |
| Primary text | `#effaff` | Main copy |
| Secondary text | `#91a8b8` | Supporting copy |
| Cyan | `#50e4ef` | Primary action and focus |
| Mint | `#79f2c0` | Success and positive state |
| Violet | `#9d8cff` | Restrained secondary accent |
| Brand blue | `#3984ff` | Secondary brand accent |
| Border | `rgba(137,199,220,.17)` | Structural separation |

## Typography

- Family: Vazirmatn, loaded from the same public font distribution used by the current RemoteVM brand site.
- Persian body copy: 14–16 CSS px where space permits, with line-height around 1.8–2.1.
- Main entry title: responsive 24–36 CSS px; avoid oversized landing-page display typography.
- Room identifiers and URLs: left-to-right, left-aligned, and allowed to wrap.
- Use font weight for hierarchy; do not bold every label.

## Composition

### Entry
- Desktop: two-column composition; product identity and concise context on one side, create/join actions or the active form on the other.
- Mobile: single-column stack with identity first and primary task immediately visible.
- Create and join remain distinct, keyboard-operable choices.
- Forms keep visible labels, persistent values, and inline validation.

### Active call
- Header is compact and stable.
- The embedded video remains the dominant surface.
- Keep the existing iframe origin, URL parameters, permissions, sizing contract, and fullscreen behavior unchanged.
- Do not invent camera/microphone state in the parent document.

### Help and recovery
- Help uses readable article sections and restrained structural surfaces.
- 404 identifies the product as RemoteVM Call and points back to the actual Call home and local help page.

## Interaction and accessibility

- Focus indicator: 2px cyan outline with visible offset.
- Controls retain practical touch dimensions (approximately 44–48px minimum).
- Reduced-motion preference disables nonessential animation and transitions.
- Inputs for user names, room IDs, and passwords remain LTR.
- No action is exposed only through hover.

## Protected behavior

No JavaScript business logic was intentionally changed. The following must remain intact:
- `createCall`, `joinCall`, `enterCall`, and room validation.
- Local storage and previous-room restoration.
- Password visibility and room detail copy actions.
- Loading, timeout, retry, failure recovery, and call timer.
- Iframe URL and permissions policy.
- Media permission delegation to the embedded call service.
- Leave-call cleanup and keyboard shortcuts.

## QA record

- Source-level changes applied to `index.html`, `help.html`, and `404.html`.
- Existing JavaScript blocks were not intentionally edited.
- Browser screenshot QA, keyboard walkthrough, zoom checks, and live cross-origin call inspection are not yet recorded. Do not treat this document as visual verification or WCAG certification.
