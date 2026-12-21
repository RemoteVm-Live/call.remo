# RemoteVM Call — Manual Regression Checklist

Run these checks against a non-production deployment before promoting the branch. Use two separate browsers/devices for host and guest tests.

## Room and invitation

- [ ] Create a room without a password.
- [ ] Create a room with a password containing supported alphanumeric characters.
- [ ] Verify the displayed invitation URL is a guest URL: it contains `room`, but neither `proxy`, `wss`, nor `host`.
- [ ] Verify the in-call copy action produces the same guest URL contract, with neither `proxy`, `wss`, nor `host`.
- [ ] Verify the host iframe URL still contains `room` and `host`, but neither `proxy` nor `wss`.
- [ ] Join as a guest with the correct password.
- [ ] Join with an incorrect password and verify the embedded service reports the error.
- [ ] Open room history after a reload; verify the saved password is restored to the matching host or guest form.

## Storage and input safety

- [ ] Inspect localStorage after creating/joining a password-protected room. Verify the password and room links are present in the versioned `savedRooms` record and understand that they are plaintext.
- [ ] Seed legacy localStorage entries containing password fields, reload, and verify migration preserves only validated alphanumeric credentials.
- [ ] Test malformed JSON and `null` values in the three stored records; the page should recover without a fatal UI error.
- [ ] Try a display name with HTML-like content through DevTools/localStorage; it must render as text and never execute markup.
- [ ] Generate multiple room IDs and confirm the expected `call` prefix and alphanumeric format.

## Call lifecycle

- [ ] Double-click host entry; only one iframe navigation should start.
- [ ] Double-click guest entry; only one iframe navigation should start.
- [ ] Simulate a slow iframe load; timeout should restore the form and show one error.
- [ ] Leave or retry while loading; the previous timeout must not fire afterward.
- [ ] Trigger iframe load and verify the loading overlay clears, but the UI does not claim that WebRTC/media is connected.
- [ ] Leave after load; verify the parent sends `{ close: true }` to the exact embedded server origin before iframe reset, and the timer stops.
- [ ] After leaving, verify both host and guest saved-room lists are immediately visible on the home screen without refreshing.
- [ ] Select a saved host room from the home screen; verify the create form, password, guest invitation, and host preload state are restored.
- [ ] Select a saved guest room from the home screen; verify the join form restores name, room ID, password, and preview preference.
- [ ] Repeat exit and re-entry several times; verify a fresh iframe context is created each time and the same saved room remains selectable.
- [ ] Create a call, enter it, leave, then create a second call with a newly generated room ID; the second host iframe must preload and enter normally.
- [ ] Leave a call, select its saved room from the previous-room list, and create it again; the saved room ID must be reused without stale iframe state.
- [ ] Repeat the previous-room flow twice in the same page session; each entry must use a fresh iframe context while keeping the selected room ID.
- [ ] Trigger a failure and retry; no stale callbacks or duplicate timers should remain.

## Media and signaling — requires live service validation

- [ ] Test camera permission: Allow, Deny, and previously blocked.
- [ ] Test microphone permission independently.
- [ ] Test screen sharing if the embedded service exposes it.
- [ ] Verify the embedded service connects using its server-side/default signaling configuration, without a `wss` query override.
- [ ] Verify host and guest connect to the same room and exchange two-way audio/video.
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
