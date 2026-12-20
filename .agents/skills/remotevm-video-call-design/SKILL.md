---
name: remotevm-video-call-design
description: Product-design and implementation standard for RemoteVM Call. Use for any UX, UI, visual-system, responsive, accessibility, or interaction change in this repository.
---

# RemoteVM Video Call Design

## Mission

Design RemoteVM Call as a focused, trustworthy video-communication product—not a generic SaaS dashboard or a decorative AI-generated landing page. Optimize the user's path from arriving at the site to successfully joining a conversation. Make the call itself the primary product surface.

This skill is a repository-specific synthesis of established product-design practice: user-centered design, task-flow analysis, progressive disclosure, platform conventions, WCAG 2.2 AA, responsive web design, and evidence-based design QA. It is not copied from another product or design system.

## Mandatory operating sequence

1. **Understand the product and constraints.** Read the repository entry points, existing plans, scripts, and relevant behavior before proposing changes.
2. **Map the real experience.** Identify user roles, tasks, states, transitions, failure paths, and cross-origin boundaries.
3. **Audit before styling.** Record concrete problems, severity, affected users, and evidence. Distinguish source inspection from browser-observed evidence.
4. **Define the design system.** Establish semantic tokens, typography, spacing, layout, component rules, interaction states, and responsive behavior before page-level styling.
5. **Explore alternatives.** Present three materially different design directions when the visual direction is not already selected. Explain trade-offs and recommend one; do not silently implement an unapproved direction.
6. **Implement in controlled slices.** Preserve application behavior and keep changes scoped. Prefer semantic HTML and maintainable CSS over unnecessary dependencies.
7. **Verify.** Run available checks and test representative states, devices, keyboard interaction, and failure recovery. Do not claim visual QA without browser-rendered evidence.
8. **Document decisions.** Update the design rationale, acceptance criteria, and QA record alongside implementation.

## Product principles

- Conversation over chrome: the remote participant/video is the dominant visual content during a call.
- Fast entry: create/join actions are immediately understandable and do not demand irrelevant setup.
- Calm confidence: use restrained visual emphasis, clear state language, and predictable controls.
- Honest status: never imply camera, microphone, or network readiness unless it is actually known.
- Recoverability: explain what happened and provide the next useful action.
- Responsive by intent: mobile is a first-class call experience, not a squeezed desktop layout.
- Accessibility is structural, not a final cosmetic pass.
- Brand character comes from deliberate typography, composition, and product details—not effects.

## Anti-patterns (avoid unless evidence justifies them)

- Generic dark SaaS styling as a default.
- Decorative gradients, glow, glassmorphism, blur, and oversized shadows without a functional purpose.
- A card for every content group; nested cards and repeated rounded containers.
- Arbitrary cyan/blue accents, excessive pill badges, and meaningless status dots.
- Emoji or novelty illustrations as product iconography.
- Unmotivated animation, floating ornaments, parallax, or hover-only information.
- Huge hero headlines that push the actual call task below the fold.
- Repeating the same visual pattern across sections regardless of content.
- Low-contrast muted text, tiny controls, icon-only actions without accessible names.
- Fake controls or visual-only states presented as working functionality.
- Replacing real product behavior with a visual mock or changing the iframe contract to simplify styling.

## Required references

Before substantial work, read the relevant files in this directory:

- `references/product-ux.md`
- `references/visual-system.md`
- `references/accessibility.md`
- `references/implementation-qa.md`

## Scope and protected contracts

Unless the user explicitly authorizes functional changes, preserve:

- Existing room creation/joining semantics, identifiers, validation, password handling, and persistence.
- API endpoints, request/response shapes, and `SERVER_URL`.
- Iframe origin, URL construction, query parameters, permissions policy, and fullscreen behavior.
- Camera/microphone permission delegation and the recently corrected media-permission flow.
- Existing event handlers, call lifecycle, retry/timeout behavior, and cleanup.
- Navigation destinations, user-facing content meaning, and public routes.

Do not infer that cross-origin iframe media state is observable by the parent page. Design parent-page states around facts the parent can actually know.

## Definition of done

A design change is not complete until:
- The user task and all relevant states are represented.
- The visual system is coherent and documented.
- RTL and narrow-screen behavior are checked.
- Keyboard, focus, contrast, and reduced-motion behavior are addressed.
- Existing functional contracts are regression-checked.
- Browser screenshots exist for the states claimed as visually verified.
- Known limitations and unverified states are stated explicitly.
