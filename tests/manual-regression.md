# RemoteVM Call — Manual Regression Checklist

Run these checks against a non-production deployment before promoting the branch. Use two separate browsers/devices for host and guest tests.

## Room and invitation

- [ ] Create a room without a password.
- [ ] Create a room with a password containing supported alphanumeric characters.
- [ ] Verify the displayed invitation URL is a guest URL: it contains `room` and `wss`, but neither `proxy` nor `host`.
- [ ] Verify the in-call copy action produces the same guest URL contract, excluding both `proxy` and `host`.
- [ ] Verify the host iframe URL still contains `proxy`, `room`, `host`, and `wss`.
- [ ] Join as a guest with the correct password.
- [ ] Join with an incorrect password and verify the embedded service reports the error.
- [ ] Open room history after a reload; verify the password is blank and must be entered again.

## Storage and input safety

- [ ] Inspect localStorage after creating/joining a password-protected room. No `password` property or password value should exist in `callInfo` or `previousRooms`.
- [ ] Seed legacy localStorage entries containing password fields, reload, and verify migration removes those fields.
- [ ] Test malformed JSON and `null` values in the three stored records; the page should recover without a fatal UI error.
- [ ] Try a display name with HTML-like content through DevTools/localStorage; it must render as text and never execute markup.
- [ ] Generate multiple room IDs and confirm the expected `call` prefix and alphanumeric format.

## Call lifecycle

- [ ] Double-click host entry; only one iframe navigation should start.
- [ ] Double-click guest entry; only one iframe navigation should start.
- [ ] Simulate a slow iframe load; timeout should restore the form and show one error.
- [ ] Leave or retry while loading; the previous timeout must not fire afterward.
- [ ] Trigger iframe load and verify the loading overlay clears, but the UI does not claim that WebRTC/media is connected.
- [ ] Leave after load; timer stops and iframe is reset.
- [ ] Trigger a failure and retry; no stale callbacks or duplicate timers should remain.

## Media and signaling — requires live service validation

- [ ] Test camera permission: Allow, Deny, and previously blocked.
- [ ] Test microphone permission independently.
- [ ] Test screen sharing if the embedded service exposes it.
- [ ] Verify the iframe can reach the Hucanna WSS endpoint from the deployed origin, both with and without VPN.
- [ ] Verify `director-connected` is received by the host iframe before the host entry button is enabled.
- [ ] Verify the guest receives `joining-room` or `director-connected` before the parent loading overlay is dismissed.
- [ ] Block the WSS endpoint in DevTools and verify the UI reports signaling timeout instead of false success.
- [ ] Confirm an iframe `load` event alone never marks the room as ready.
- [ ] Confirm the server actually consumes the decoded `wss` query parameter.
- [ ] Verify host and guest connect to the same room and exchange two-way audio/video.
- [ ] With signaling connected but media blocked, verify the UI does not claim that audio/video is connected; test ICE/STUN/TURN independently.
- [ ] Test relay reconnect after temporary network loss.
- [ ] Test a browser/device with no camera and a device with camera already in use.

## Responsive and accessibility

- [ ] Test 320px, 375px, 768px, and desktop widths.
- [ ] Test mobile landscape with a short viewport.
- [ ] Navigate all parent-page controls using Tab, Enter, and Space.
- [ ] Verify iframe has an accessible title and toast/loading messages are announced.
- [ ] Verify reduced-motion preference is respected.

## Release gate

Do not call the call flow production-ready until the live signaling/media checks pass. A successful iframe `load` event is not proof of room membership, WebSocket connectivity, or media establishment.
