# Camera and Microphone Permission Flow — Implementation Plan

## Scope
- Target repository: `RemoteVm-Live/call.remo`
- Base branch: `Gpt-design`
- Implementation branch: `fix/media-permission-flow`
- Production branch/domain and `main` remain untouched.
- Change is limited to the call-entry flow in `index.html`, plus this plan.

## Root cause
Both `enterCall()` and `joinCall()` awaited `checkMediaAccess()` before creating/navigating the call iframe. That helper called `navigator.mediaDevices.getUserMedia({ video: true, audio: true })` and returned failure when permission was denied, unavailable, or blocked. The callers then threw, restored the login UI, and never loaded the embedded call service. Consequently, the user could not reach the service's own camera/microphone permission UI.

## Implementation steps
1. Remove the mandatory parent-page `getUserMedia()` preflight from both host and guest entry paths.
2. Remove the now-unused `checkMediaAccess()` helper so no hidden eager permission request remains.
3. Keep iframe creation and its existing `allow="camera; microphone; display-capture; fullscreen"` permissions policy intact.
4. Preserve existing room/user data persistence, URL construction, iframe load/error handling, retry behavior, and timeout behavior.
5. Keep local stream cleanup defensive: `localStream` is stopped on failure/exit if another future feature ever assigns it; this change does not acquire a stream in the parent document.

## Verification matrix
- Host creates a room and enters without previously granting camera/microphone permission: iframe must load; the embedded service should be able to request permission.
- Guest joins without previously granting permission: same expected behavior.
- Permission denied at the embedded service: the room page remains available to show its own explanation/retry controls; the parent page must not abort before iframe navigation.
- Permission already granted: room entry proceeds without an additional parent-page prompt.
- Camera/microphone absent or busy: the parent page must not misclassify this as an iframe-load failure.
- Genuine iframe load error and 30-second timeout: existing failure/retry UI remains in place and room details remain available.
- Exit/failure cleanup: any non-null parent-owned `localStream` is stopped.

## Important limitation
The parent page cannot inspect the embedded service's cross-origin permission result. It can delegate permission UX to the iframe and grant the iframe the relevant browser capabilities, but it cannot guarantee that the browser, operating system, or device will allow capture. If permission was previously blocked, the user may still need to change the site permission in browser settings.

## Deployment
No merge, production deployment, or changes to `main` are part of this task. Validate the branch and its GitHub Actions checks before considering promotion.
