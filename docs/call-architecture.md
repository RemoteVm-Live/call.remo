# RemoteVM Call — Architecture Notes

## Runtime boundary

The GitHub Pages application is the room-entry and invitation shell. The actual media session runs on `https://server.online-exam.ir` inside a cross-origin iframe. The parent page therefore cannot inspect the iframe DOM, media permissions, WebRTC peer state, or its WebSocket connection.

The parent must distinguish these milestones:

1. Invitation parameters prepared.
2. Iframe document loaded.
3. Embedded call service connected to signaling.
4. Media permissions granted and media session established.

The current parent implementation can reliably observe only the first two. It must not describe iframe `load` as a connected call. The visible timer is consequently labelled as elapsed time since the call page loaded, not verified media duration.

## URL contract

- Host iframe URL: `room`, `host`, optional `p`, and optional `minipreview`; it must not include `proxy` or `wss`.
- Guest invitation URL: `room`, optional `p`, and optional `minipreview`; it must not include `proxy` or `wss`.
- The invitation shown to users and copied from the in-call menu must be the guest URL, never the host URL.
- `buildCallUrl()` uses `URL` and `URLSearchParams`; do not concatenate user-controlled values into a query string.
- Signaling selection is not overridden by client-generated query parameters; the destination service must use its own configured/default signaling path.

## Local persistence policy

The browser stores a versioned \`savedRooms\` record (schema version 2) containing room ID, display name, password, preview preference, role, host URL, guest URL, creation time, and last-used time. Passwords and links are retained in localStorage as requested; they are plaintext and readable by JavaScript running on this origin, so an XSS vulnerability could expose them. This is a convenience feature, not encrypted credential storage.

History identity is the combination of role and room ID, so the same room can have separate host and guest entries. Host history is shown in the create/reuse list; guest history is shown in the join list. Legacy \`previousRooms\` entries are migrated as role-ambiguous records and remain selectable in both lists. Legacy entries cannot recover passwords that were never persisted.

Stored URL strings are not trusted; links are always rebuilt from canonical room fields using the configured server origin. The guest URL is the invitation/copy link; the host URL is used only to preload the host session. Records are deduplicated by role plus room ID, ordered by last use, and capped at the configured history limit.

## Parent/iframe integration contract — pending server support

The parent preserves the user-name span during call entry so repeated host and guest sessions do not invalidate required DOM references. Preload cancellation and failed guest loads send a best-effort hangup before iframe teardown. The parent currently treats iframe load as page readiness only. To expose trustworthy connection state, the embedded service should send a structured message to the parent, for example:

```js
window.parent.postMessage({
  channel: 'remotevm-call',
  version: 1,
  state: 'connected'
}, 'https://call.remotevm.ir');
```

The parent must accept messages only when both `event.origin === 'https://server.online-exam.ir'` and `event.source === iframe.contentWindow`, then validate the channel, version, and allowed state values. The service should emit explicit states such as `connecting`, `connected`, `disconnected`, and `error`. Do not trust arbitrary postMessage payloads.

This protocol is documentation only; it is not implemented by the remote signaling/media service in this repository.

## Resource lifecycle

- Leaving an active call sends the VDO.Ninja IFRAME API `{ close: true }` command to the configured iframe origin (`https://server.online-exam.ir`) before removing the browsing context.
- The API does not provide a guaranteed close acknowledgement; the parent allows a short 250 ms processing window, then removes and recreates the iframe as a deterministic fallback. This is best-effort remote hangup, not proof that every remote peer observed the disconnect.
- The post-exit home screen renders host and guest history directly. Selecting a host history item restores its room credentials and invitation display, then starts a fresh host preload; selecting a guest history item opens the join form with the saved values.
- History is re-rendered idempotently after UI reset and remains in localStorage.
- One active iframe load attempt is allowed at a time.
- Each attempt receives a monotonically increasing ID; callbacks from older attempts are ignored.
- The iframe timeout is cleared on load, error, retry, failure cleanup, and leave.
- The call timer is idempotent and its interval is cleared before restart or exit.
- Parent-owned media tracks, if introduced later, must be stopped on every failure and leave path. The current page does not acquire media tracks itself.

## Security and browser constraints

- User-controlled display names are rendered as text, never HTML.
- Room IDs use Web Crypto randomness and are constrained to 6–64 alphanumeric characters across both create and join forms.
- Room passwords are persisted in localStorage by explicit product decision; they are plaintext and exposed to same-origin JavaScript.
- Iframe title and referrer policy are explicit.
- Camera, microphone, and screen capture permissions remain delegated to the embedded service; browser and server Permissions Policy headers still need production verification.
