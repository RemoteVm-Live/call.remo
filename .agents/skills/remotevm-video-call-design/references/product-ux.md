# Product UX: RemoteVM Call

## Product model

RemoteVM Call is a Persian RTL browser experience with two major surfaces:
1. Entry and room management (create a room, join a room, review/share room details).
2. The actual conversation surface, embedded from a separate call service.

The parent page and embedded call service are separate trust and runtime boundaries. Do not design as though the parent can inspect all media permissions, device state, participant state, or call telemetry inside a cross-origin iframe.

## Primary user journeys

### Host
1. Understand the two primary choices.
2. Choose create room.
3. Enter only required identity/room information.
4. Receive clear validation and progress feedback.
5. Review room details and share invitation information.
6. Enter the call.
7. If the iframe fails, retain useful room details and offer a retry path.

### Guest
1. Choose join room.
2. Enter display name, room ID, and password only when required.
3. Receive actionable validation.
4. Enter the call.
5. If joining fails, distinguish invalid room/password from network or embedded-service failure where the parent can reliably know the difference.

### Participant during a call
1. See the remote conversation as the dominant surface.
2. Find microphone, camera, and leave controls without searching.
3. Understand connection/loading/failure states.
4. Recover from permission or connectivity problems using instructions appropriate to the actual system boundary.

## State inventory

Design and review at minimum:
- Initial landing/entry
- Create mode
- Join mode
- Invalid/missing input
- Submitting/loading
- Room created
- Copy/share success and failure
- Entering call
- Iframe loading
- Iframe load error
- Timeout
- Retry
- Call active
- Mobile narrow viewport
- Keyboard focus
- Reduced-motion preference

Where the embedded service owns a state, do not fabricate it in the parent UI. If the iframe cannot be inspected, label that as an evidence limitation.

## Interaction rules

- Keep create and join as the two clear primary tasks.
- Show only fields relevant to the selected task.
- Use visible labels; placeholders are examples, not labels.
- Explain validation next to the relevant field and preserve entered values after recoverable errors.
- Use button labels that describe outcomes, not vague verbs.
- Loading feedback must identify the action being performed and prevent accidental duplicate submission where current behavior supports it.
- Copy/share feedback must be announced to assistive technology.
- Destructive or leave actions need clear labels and appropriate confirmation only when the consequence is genuinely irreversible.
- Do not use hover as the only way to expose an action.
- Keep focus visible and predictable when panels or modes change.

## Video-call layout

- Give the video stage the largest uninterrupted region.
- Keep persistent controls grouped and reachable; do not scatter them into decorative cards.
- Use familiar control placement and unambiguous active/muted/disabled states.
- Ensure control contrast against both dark and light video content (use a deliberate backing surface where needed).
- Keep labels or tooltips available for icon-only controls.
- On small screens, account for browser chrome, safe areas, landscape orientation, and the on-screen keyboard.
- Avoid controls covering faces or critical video content.
- Preserve iframe permissions and sizing behavior unless a separate functional change is approved.

## Content and microcopy

Write concise Persian UI copy. Prefer direct, actionable language:
- State what happened.
- State what the user can do next.
- Avoid blaming the user.
- Avoid technical jargon unless it is necessary; when needed, explain it.
- Do not promise that camera/microphone access is granted merely because the user clicked a button.

## UX review questions

- Can a first-time user identify create vs join immediately?
- Is the next action obvious in each state?
- Does the page preserve context after an error?
- Is the difference between room validation, iframe loading, permission denial, and device failure clear?
- Can all primary actions be completed with keyboard and touch?
- Does the mobile layout prioritize the call rather than decorative header content?
- Are parent-page and iframe responsibilities represented honestly?
