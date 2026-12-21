import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/call-app.js', import.meta.url), 'utf8');
const helper = source.match(/function buildCallUrl\(params\) \{[\s\S]*?\n        \}/);
const serverUrl = source.match(/const SERVER_URL = '([^']+)'/);

assert.ok(helper && serverUrl, 'URL builder and server origin must exist in the application source');
const vmSource = 'const SERVER_URL = ' + JSON.stringify(serverUrl[1]) +
    '; ' + helper[0] + '\nbuildCallUrl;';
const buildCallUrl = vm.runInNewContext(vmSource, { URL });

test('encodes room and password parameters without signaling overrides', () => {
    const result = new URL(buildCallUrl(['room=room-123', 'p=a&b', 'minipreview']));
    assert.equal(result.origin, 'https://server.online-exam.ir');
    assert.equal(result.searchParams.has('wss'), false);
    assert.equal(result.searchParams.get('room'), 'room-123');
    assert.equal(result.searchParams.get('p'), 'a&b');
    assert.equal(result.searchParams.has('minipreview'), true);
});

test('both participants use the same room URL without host or director role parameters', () => {
    const create = new URL(buildCallUrl(['room=shared-room', 'p=secret123']));
    const join = new URL(buildCallUrl(['room=shared-room', 'p=secret123']));
    for (const url of [create, join]) {
        assert.equal(url.searchParams.get('room'), 'shared-room');
        assert.equal(url.searchParams.get('p'), 'secret123');
        assert.equal(url.searchParams.has('host'), false);
        assert.equal(url.searchParams.has('director'), false);
        assert.equal(url.searchParams.has('proxy'), false);
        assert.equal(url.searchParams.has('wss'), false);
    }
    assert.equal(create.toString(), join.toString());
});

test('URL builder strips proxy and wss even when a caller supplies them', () => {
    const result = new URL(buildCallUrl(['proxy', 'proxy=', 'wss=wss%3A%2F%2Fexample.test%2Fws', 'room=proxy-free-room', 'host']));
    assert.equal(result.searchParams.has('proxy'), false);
    assert.equal(result.searchParams.has('wss'), false);
    assert.equal(result.searchParams.has('host'), false);
    assert.equal(result.searchParams.get('room'), 'proxy-free-room');
});

test('create, join, saved-room, and copy links never append host or director parameters', () => {
    const createStart = source.indexOf('async function createCall()');
    const createEnd = source.indexOf('async function enterCall()', createStart);
    const createBody = source.slice(createStart, createEnd);
    assert.ok(createBody.includes('const roomParams = [`room=${roomId}`]'));
    assert.doesNotMatch(createBody, /hostParams|\.push\(['"`]host['"`]\)/);
    assert.doesNotMatch(createBody, /director/);

    const joinStart = source.indexOf('async function joinCall()');
    const joinEnd = source.indexOf('function restoreLoginAfterCallFailure()', joinStart);
    const joinBody = source.slice(joinStart, joinEnd);
    assert.ok(joinBody.includes('const roomParams = [`room=${roomId}`]'));
    assert.doesNotMatch(joinBody, /['"`]host['"`]/);
    assert.doesNotMatch(joinBody, /director/);

    const savedStart = source.indexOf('function buildSavedRoomLinks(');
    const savedEnd = source.indexOf('function normalizeSavedRoom(', savedStart);
    const savedBody = source.slice(savedStart, savedEnd);
    assert.match(savedBody, /return \{ guestLink: roomLink, hostLink: roomLink \}/);
    assert.doesNotMatch(savedBody, /['"`]host['"`]|director/);
});

test('saved room records persist passwords, role, and both rebuilt links', () => {
    const saveStart = source.indexOf('function saveToLocalStorage()');
    const saveEnd = source.indexOf('function populatePreviousRooms()', saveStart);
    assert.ok(saveStart >= 0 && saveEnd > saveStart);
    const saveBody = source.slice(saveStart, saveEnd);
    assert.match(saveBody, /password: callInfo\.password/);
    assert.match(saveBody, /role, hostLink, guestLink/);
    assert.match(saveBody, /version: 2, rooms: updated/);
    assert.match(source, /function normalizeSavedRoom/);
    assert.match(source, /function getSavedRooms/);
    assert.match(source, /function buildSavedRoomLinks/);
    assert.match(source, /Persisted URLs are untrusted/);
    assert.match(source, /role === 'host' \|\| room\.role === 'legacy'/);
    assert.match(source, /role === 'guest' \|\| room\.role === 'legacy'/);
    assert.doesNotMatch(source, /userInfoDisplay\.textContent\s*=/);
});

test('saved room identity is role-scoped and room IDs have no legacy 20-character cap', () => {
    const saveStart = source.indexOf('function saveToLocalStorage()');
    const saveEnd = source.indexOf('function populatePreviousRooms()', saveStart);
    const saveBody = source.slice(saveStart, saveEnd);
    assert.match(saveBody, /room\.role === role && room\.roomId === callInfo\.roomId/);
    assert.match(source, /\^\[a-zA-Z0-9\]\{6,64\}\$/);
    assert.doesNotMatch(source, /\{6,20\}/);
});

test('call frame attempts invalidate stale callbacks and clear their timeout', () => {
    const loaderStart = source.indexOf('function loadCallFrame(');
    const loaderEnd = source.indexOf('function ', loaderStart + 12);
    const loaderBody = source.slice(loaderStart, loaderEnd);
    assert.match(loaderBody, /attemptId !== callAttemptId/);
    assert.match(loaderBody, /clearIframeLoadTimeout\(\)/);
    assert.match(source, /function restoreLoginAfterCallFailure\(\)[\s\S]*?clearIframeLoadTimeout\(\)/);
});


test('host preload state is cleared when a call iframe is reset', () => {
    const helperStart = source.indexOf('function resetHostFramePreloadState()');
    const helperEnd = source.indexOf('function resetVideoFrame()', helperStart);
    const helper = source.slice(helperStart, helperEnd).trim();
    assert.ok(helperStart >= 0 && helperEnd > helperStart, 'host preload reset helper must exist');

    const cleared = [];
    const enterButton = {
        disabled: false,
        attributes: {},
        setAttribute(name, value) { this.attributes[name] = value; }
    };
    const context = {
        hostFramePreloadTimeout: 42,
        hostFramePreloadState: 'ready',
        hostFramePreloadUrl: 'https://server.online-exam.ir/?room=old-room',
        window: { clearTimeout(id) { cleared.push(id); } },
        document: { getElementById(id) { return id === 'enterCallBtn' ? enterButton : null; } }
    };
    vm.runInNewContext(helper + '; globalThis.resetHostFramePreloadState = resetHostFramePreloadState;', context);
    context.resetHostFramePreloadState();

    assert.deepEqual(cleared, [42]);
    assert.equal(context.hostFramePreloadTimeout, null);
    assert.equal(context.hostFramePreloadState, 'idle');
    assert.equal(context.hostFramePreloadUrl, '');
    assert.equal(enterButton.disabled, true);
    assert.equal(enterButton.attributes['aria-disabled'], 'true');
});

test('resetting the iframe detaches old callbacks without navigating to an empty URL', () => {
    const resetStart = source.indexOf('function resetVideoFrame()');
    const resetEnd = source.indexOf('function leaveCall()', resetStart);
    const resetBody = source.slice(resetStart, resetEnd);
    assert.match(resetBody, /resetHostFramePreloadState\(\)/);
    assert.match(resetBody, /oldIframe\.onload = null/);
    assert.match(resetBody, /oldIframe\.onerror = null/);
    assert.match(resetBody, /oldIframe\.remove\(\)/);
    assert.doesNotMatch(resetBody, /oldIframe\.src\s*=\s*['"]['"]/);
});

test('re-enter does not depend on the iframe src string after its load event', () => {
    const enterStart = source.indexOf('async function enterCall()');
    const enterEnd = source.indexOf('async function joinCall()', enterStart);
    const enterBody = source.slice(enterStart, enterEnd);
    assert.match(enterBody, /hostFramePreloadState !== 'ready'/);
    assert.match(enterBody, /!iframe/);
    assert.doesNotMatch(enterBody, /!iframe\.src/);
});

test('leaving a call keeps saved room and user records available for reuse', () => {
    const leaveStart = source.indexOf('async function leaveCall()');
    const leaveEnd = source.indexOf('function showToast()', leaveStart);
    const leaveBody = source.slice(leaveStart, leaveEnd);
    assert.match(leaveBody, /callInfo = \{\}/);
    assert.match(leaveBody, /userInfo = \{\}/);
    assert.doesNotMatch(leaveBody, /localStorage\.removeItem/);
    assert.match(source, /function populatePreviousRooms\(\)[\s\S]*?roomInput\.value = room\.roomId/);
    assert.match(source, /function selectAction\(action(?:, preserveRoom = false)?\)[\s\S]*?generateRoomId\(\)/);
});



test('all UI and host-preload helpers are declared, not merely referenced', () => {
    for (const name of [
        'toggleAccordion', 'togglePasswordVisibility', 'restrictInput',
        'selectAction', 'generateRoomId', 'backToActionSelection',
        'preloadHostCallFrame', 'failHostFramePreload'
    ]) {
        assert.ok(source.includes('function ' + name + '('), name + ' must have a function declaration');
    }
});

test('selecting a saved host room restores its values and starts a fresh preload', () => {
    const populateStart = source.indexOf('function populatePreviousRooms()');
    const populateEnd = source.indexOf('async function createCall()', populateStart);
    const populateBody = source.slice(populateStart, populateEnd);
    assert.ok(populateBody.includes("callInfo = { roomId: room.roomId, password: room.password"));
    assert.ok(populateBody.includes("userInfo = { name: room.name }"));
    assert.ok(populateBody.includes("preloadHostCallFrame(room.hostLink)"));
    assert.ok(populateBody.includes("passwordInput.value = room.password"));
});

test('leave and UI reset preserve the saved room store for later selection', () => {
    const leaveStart = source.indexOf('async function leaveCall()');
    const leaveEnd = source.indexOf('function showToast()', leaveStart);
    const leaveBody = source.slice(leaveStart, leaveEnd);
    const resetStart = source.indexOf('function resetUI()');
    const resetEnd = source.indexOf('function isTrustedCallLink()', resetStart);
    const resetBody = source.slice(resetStart, resetEnd);
    assert.ok(!leaveBody.includes('localStorage.removeItem') && !leaveBody.includes('localStorage.clear'));
    assert.ok(!resetBody.includes('localStorage.removeItem') && !resetBody.includes('localStorage.clear'));
    assert.ok(leaveBody.includes('resetUI()'));
    assert.ok(resetBody.includes('resetVideoFrame()'));
    assert.ok(source.includes("localStorage.setItem('savedRooms'"));
});

test('saved passwords are restored to the matching create or join form', () => {
    const loadStart = source.indexOf('function loadStoredData()');
    const loadEnd = source.indexOf('function saveToLocalStorage()', loadStart);
    const loadBody = source.slice(loadStart, loadEnd);
    assert.ok(loadBody.includes("password: typeof storedCallInfo.password === 'string'"));
    assert.ok(loadBody.includes("callInfo.role === 'host' ? (callInfo.password || '') : ''"));
    assert.ok(loadBody.includes("callInfo.role === 'guest' ? (callInfo.password || '') : ''"));
});


test('leaving sends a VDO.Ninja hangup to the exact embedded server origin before iframe reset', () => {
    const hangupStart = source.indexOf('function requestEmbeddedCallHangup()');
    const hangupEnd = source.indexOf('function resetVideoFrame()', hangupStart);
    const hangupBody = source.slice(hangupStart, hangupEnd);
    assert.ok(hangupBody.includes('postMessage({ close: true }, new URL(SERVER_URL).origin)'));
    assert.ok(hangupBody.includes('window.setTimeout'));
    assert.ok(hangupBody.includes('250'));
    const leaveStart = source.indexOf('async function leaveCall()');
    const leaveEnd = source.indexOf('function showToast()', leaveStart);
    const leaveBody = source.slice(leaveStart, leaveEnd);
    assert.ok(leaveBody.includes('await requestEmbeddedCallHangup()'));
    const hangupIndex = leaveBody.indexOf('await requestEmbeddedCallHangup()');
    assert.ok(hangupIndex >= 0 && leaveBody.indexOf('resetUI()', hangupIndex) > hangupIndex);
});

test('saved room history is rendered on the post-exit home screen and can restore either role', () => {
    assert.ok(source.includes("'previousCreateRoomsHome'"));
    assert.ok(source.includes("'previousJoinRoomsHome'"));
    assert.ok(source.includes('selectAction(isHost ? \'create\' : \'join\', true)'));
    assert.ok(source.includes('if (!preserveRoom) generateRoomId()'));
    const populateStart = source.indexOf('function populatePreviousRooms()');
    const populateEnd = source.indexOf('function toggleAccordion', populateStart);
    const populateBody = source.slice(populateStart, populateEnd);
    assert.ok(populateBody.includes('preloadHostCallFrame(room.hostLink)'));
    assert.ok(populateBody.includes("successMessage.style.display = 'block'"));
});


test('Mini self-preview is opt-in and does not leak between create and join forms', () => {
    const linksStart = source.indexOf('function buildSavedRoomLinks(');
    const linksEnd = source.indexOf('function normalizeSavedRoom(', linksStart);
    const linksBody = source.slice(linksStart, linksEnd);
    assert.match(linksBody, /miniPreview \? \['minipreview'\] : \[\]/);
    const saveStart = source.indexOf('function saveToLocalStorage()');
    const saveEnd = source.indexOf('function populatePreviousRooms()', saveStart);
    const saveBody = source.slice(saveStart, saveEnd);
    assert.match(saveBody, /callInfo\.miniPreview = Boolean\(callInfo\.miniPreview\)/);
    assert.doesNotMatch(saveBody, /miniPreviewCreate.*checked|miniPreviewJoin.*checked/);
    assert.match(source, /const miniPreview = miniPreviewCreate \? miniPreviewCreate\.checked : false/);
    assert.match(source, /const miniPreview = document\.getElementById\('miniPreviewJoin'\) \? document\.getElementById\('miniPreviewJoin'\)\.checked : false/);
});

test('room IDs and optional room passwords respect VDO.Ninja 49-character maximum', () => {
    assert.match(source, /\^\[a-zA-Z0-9\]\{6,49\}\$/);
    assert.match(source, /\^\[a-zA-Z0-9\]\{0,49\}\$/);
    assert.match(source, /\^\[a-zA-Z0-9\]\{1,49\}\$/);
});
