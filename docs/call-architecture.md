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

The browser may retain non-secret convenience data: room ID, display name, preview preference, and timestamp. It must not persist room passwords. Legacy `callInfo` and `previousRooms` records are sanitized during migration. Passwords must be re-entered after a reload.

The password still appears in the call service query string when the existing server contract requires `p`. This can expose it through browser history, copied URLs, screenshots, and server/proxy logs. A stronger long-term design is a short-lived, server-issued invitation token instead of a reusable password in the URL.

## Parent/iframe integration contract — pending server support

The parent currently treats iframe load as page readiness only. To expose trustworthy connection state, the embedded service should send a structured message to the parent, for example:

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

- One active iframe load attempt is allowed at a time.
- Each attempt receives a monotonically increasing ID; callbacks from older attempts are ignored.
- The iframe timeout is cleared on load, error, retry, failure cleanup, and leave.
- The call timer is idempotent and its interval is cleared before restart or exit.
- Parent-owned media tracks, if introduced later, must be stopped on every failure and leave path. The current page does not acquire media tracks itself.

## Security and browser constraints

- User-controlled display names are rendered as text, never HTML.
- Room IDs use Web Crypto randomness.
- Room passwords are not written to localStorage or room history.
- Iframe title and referrer policy are explicit.
- Camera, microphone, and screen capture permissions remain delegated to the embedded service; browser and server Permissions Policy headers still need production verification.
