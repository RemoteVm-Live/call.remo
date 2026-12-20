# RemoteVM Call — Three Design Directions

These are design specifications for selection, not implemented screens. All three preserve the current static HTML/JavaScript architecture and protected application contracts. Final colors and fonts must be checked against actual RemoteVM assets before implementation.

## Direction A — Quiet Utility

**Thesis:** A calm, light-first utility that gets people into a call with minimal visual noise.

- **Entry:** Warm off-white/neutral canvas, strong Persian title, two clearly differentiated text-led actions. Forms appear in a compact, left/right aligned task region without a heavy enclosing card.
- **Room details:** Simple structured rows for room ID, password, and invitation link. Copy actions are compact and explicit.
- **Call shell:** Neutral dark media stage for contrast, restrained top metadata, a single compact control dock.
- **Typography:** Highly legible Persian sans family, restrained weights, clear label/body hierarchy.
- **Color:** Neutral foundation; one verified RemoteVM accent; semantic green/red/amber only for actual states.
- **Mobile:** Single-column entry, full-width actions, bottom-aligned call controls with safe-area padding.
- **Strengths:** Fast comprehension, low cognitive load, practical and accessible.
- **Risks:** Could feel too generic unless typography, spacing, and verified brand details provide a recognizable signature.
- **Complexity:** Low to medium.

## Direction B — Studio Call

**Thesis:** An editorial, media-led communication product with a stronger typographic personality and a deliberately composed call stage.

- **Entry:** Asymmetric but balanced composition: concise product statement and task selection form a clear visual pair. No oversized marketing hero; the task remains above the fold.
- **Room details:** A distinct “invitation summary” hierarchy rather than a success gradient card.
- **Call shell:** Video owns the majority of the viewport. Participant/context metadata is quiet; controls sit in one carefully proportioned dock. The page chrome recedes when the call is active.
- **Typography:** Editorial display treatment for the page title paired with a highly readable Persian UI face for controls and forms.
- **Color:** Deep neutral media environment, warm/cool contrast used sparingly, one signature accent sourced from RemoteVM branding.
- **Mobile:** Video-first layout with a compact control row and secondary actions moved to a clearly reachable menu.
- **Strengths:** Strong product character, excellent hierarchy, visibly different from generic SaaS dashboards.
- **Risks:** Requires careful balance to avoid sacrificing entry speed or making the interface feel like a portfolio/agency concept.
- **Complexity:** Medium.

## Direction C — RemoteVM Signature

**Thesis:** A brand-led interface whose distinctiveness comes from authentic RemoteVM assets, product language, and consistent visual grammar.

- **Entry:** A restrained brand signature integrated into the layout, with create/join actions expressed as two clear paths. No invented logo, illustration, or decorative brand motif.
- **Room details:** Invitation panel uses the actual brand typography and a precise data hierarchy.
- **Call shell:** Consistent product chrome with recognizable RemoteVM accent and disciplined controls; video remains dominant.
- **Typography:** Existing verified RemoteVM type assets where available; otherwise a deliberate Persian type pairing chosen after inspecting the brand ecosystem.
- **Color:** Derived from existing RemoteVM site/logo assets, not guessed from generic blue SaaS palettes.
- **Mobile:** Same identity and hierarchy adapted to compact controls and viewport constraints.
- **Strengths:** Best long-term brand continuity across RemoteVM properties.
- **Risks:** Depends on locating reliable brand tokens/assets; weak or inconsistent upstream branding could constrain the result.
- **Complexity:** Medium to high.

## Comparison

| Criterion | A — Quiet Utility | B — Studio Call | C — RemoteVM Signature |
|---|---|---|---|
| Entry speed | Excellent | Very good | Very good |
| Distinctiveness | Medium | High | High if assets support it |
| Brand continuity | Medium | Medium | Highest |
| Visual restraint | Highest | High | High |
| Call-stage emphasis | High | Highest | High |
| Implementation risk | Lowest | Medium | Medium–high |
| Dependency on brand asset audit | Low | Medium | High |

## Recommendation

**Recommend Direction B — Studio Call**, with a brand-validation pass from Direction C. It directly addresses the central failure of the current UI: the product should feel like a communication tool, not a generic SaaS form. The call stage should become the visual anchor while the entry journey stays compact and task-first.

Do not begin implementation until the user selects A, B, or C (or requests a defined hybrid). Once selected, inspect actual brand assets and fonts, then freeze the design tokens and page-level specifications.


## Decision — selected direction

The user selected **B + C (Studio Call + RemoteVM brand)**. This is now the approved visual direction for implementation on `design/remotevm-video-call-system`.

The selected direction combines:
- Studio Call's restrained, editorial, video-first composition.
- RemoteVM's existing near-black navy, cyan, mint, violet, and Vazirmatn brand language.
- No generic SaaS card grid, ornamental glow, or fabricated logo.
- Existing call behavior and cross-origin media-permission boundaries remain protected.

Implementation status is tracked in `REMOTEVM-CALL-DESIGN-SYSTEM.md`.
