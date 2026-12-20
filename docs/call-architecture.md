# RemoteVM Call — Architecture Notes

## Runtime boundary

The GitHub Pages application is the room-entry and invitation shell. The actual media session runs on `https://server.remotevm.ir` inside a cross-origin iframe. The parent page therefore cannot inspect the iframe DOM, media permissions, WebRTC peer state, or its WebSocket connection.

The parent must distinguish these milestones:

1. Invitation parameters prepared.
2. Iframe document loaded.
3. The embedded VDO.Ninja client begins or completes room entry.
4. The host/director is present in the room.
5. Publisher/viewer media connections are established.

The parent can observe iframe `load` and documented VDO.Ninja IFRAME API messages, but it cannot inspect the cross-origin WebSocket or ICE internals. Host entry is enabled only after `director-connected`; guest loading is dismissed after `joining-room` or `director-connected`. Neither event proves two-way audio/video. The visible timer is elapsed time since room-entry acknowledgement, not verified media duration.

## URL contract

- Host iframe URL: `room`, `host`, optional `p`, optional `minipreview`, and `wss`.
- Guest invitation URL: `room`, optional `p`, optional `minipreview`, and `wss`.
- The legacy `proxy` parameter must not be emitted. The Hucanna endpoint is supplied through `wss`.
- The invitation shown to users and copied from the in-call menu must be the guest URL, never the host URL.
- `buildCallUrl()` uses `URL` and `URLSearchParams`; do not concatenate user-controlled values into a query string.
- The Hucanna relay is configured in `SIGNALING_URL`. VDO.Ninja documents `wss` as a signaling WebSocket override. It does not configure TURN/STUN or the media route; a successful signaling handshake does not guarantee media connectivity.

## Local persistence policy

The browser may retain non-secret convenience data: room ID, display name, preview preference, and timestamp. It must not persist room passwords. Legacy `callInfo` and `previousRooms` records are sanitized during migration. Passwords must be re-entered after a reload.

The password still appears in the call service query string when the existing server contract requires `p`. This can expose it through browser history, copied URLs, screenshots, and server/proxy logs. A stronger long-term design is a short-lived, server-issued invitation token instead of a reusable password in the URL.

## Parent/iframe integration contract — VDO.Ninja IFRAME API

The parent listens for documented VDO.Ninja messages from the embedded frame. It accepts a message only when both `event.origin === 'https://server.remotevm.ir'` and `event.source === iframe.contentWindow`, then validates that `event.data` is an object with a string `action`.

Relevant events:

- `joining-room`: the guest has started the room-entry flow; the parent can leave the blocking loader and show a waiting state.
- `director-connected`: the room director/host is present; this is the readiness gate for the host's Enter button.
- `guest-connected`: a participant has connected.
- `push-connection` and `view-connection`: publisher/viewer connection changes; these are media-path signals, not proof that every participant has working two-way media.

The parent does not implement a private `remotevm-call` message contract and does not infer readiness from iframe `load`. Do not describe room-entry acknowledgement as successful audio/video. The embedded service owns camera/microphone permission prompts and WebRTC negotiation.

## Resource lifecycle

- One active iframe load attempt is allowed at a time.
- Each attempt receives a monotonically increasing ID; callbacks from older attempts are ignored.
- Iframe document loading and room-signaling acknowledgement use separate timeouts. The document-load timeout is 45 seconds; the room-handshake timeout is 35 seconds.
- Both timeout classes are cleared on success, retry, failure cleanup, and leave.
- The call timer is idempotent and its interval is cleared before restart or exit.
- Parent-owned media tracks, if introduced later, must be stopped on every failure and leave path. The current page does not acquire media tracks itself.

## Security and browser constraints

- User-controlled display names are rendered as text, never HTML.
- Room IDs use Web Crypto randomness.
- Room passwords are not written to localStorage or room history.
- Iframe title and referrer policy are explicit.
- Camera, microphone, and screen capture permissions remain delegated to the embedded service; browser and server Permissions Policy headers still need production verification.
