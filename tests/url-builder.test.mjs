import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/call-app.js', import.meta.url), 'utf8');
const helper = source.match(/function buildCallUrl\(params\) \{[\s\S]*?\n        \}/);
const serverUrl = source.match(/const SERVER_URL = '([^']+)'/);
const signalingUrl = source.match(/const SIGNALING_URL = '([^']+)'/);

assert.ok(helper && serverUrl && signalingUrl, 'URL builder and its constants must exist in the application source');
const vmSource = 'const SERVER_URL = ' + JSON.stringify(serverUrl[1]) +
    '; const SIGNALING_URL = ' + JSON.stringify(signalingUrl[1]) + '; ' + helper[0] + '\nbuildCallUrl;';
const buildCallUrl = vm.runInNewContext(vmSource, { URL });

test('encodes WSS, room and password parameters', () => {
    const result = new URL(buildCallUrl(['room=room-123', 'p=a&b', 'minipreview']));
    assert.equal(result.origin, 'https://server.remotevm.ir');
    assert.equal(result.searchParams.get('wss'), 'wss://vdo-signaling-relay-v2.hucanna-shop.workers.dev/ws');
    assert.equal(result.searchParams.get('room'), 'room-123');
    assert.equal(result.searchParams.get('p'), 'a&b');
    assert.equal(result.searchParams.has('minipreview'), true);
});

test('host and guest URLs both omit proxy while preserving host privilege', () => {
    const host = new URL(buildCallUrl(['proxy', 'room=host-room', 'host']));
    const guest = new URL(buildCallUrl(['room=guest-room']));
    assert.equal(host.searchParams.has('proxy'), false);
    for (const url of [host, guest]) assert.equal(url.searchParams.get('wss'), signalingUrl[1]);
    assert.equal(guest.searchParams.has('proxy'), false);
    assert.equal(host.searchParams.has('host'), true);
    assert.equal(host.searchParams.get('room'), 'host-room');
    assert.equal(host.searchParams.has('host'), true);
    assert.equal(guest.searchParams.has('host'), false);
    assert.equal(guest.searchParams.get('room'), 'guest-room');
});

test('URL builder strips proxy even when a caller supplies it', () => {
    const result = new URL(buildCallUrl(['proxy', 'proxy=', 'room=proxy-free-room', 'host']));
    assert.equal(result.searchParams.has('proxy'), false);
    assert.equal(result.searchParams.get('room'), 'proxy-free-room');
});

test('all generated guest links omit proxy and host privilege', () => {
    const createStart = source.indexOf('async function createCall()');
    const createEnd = source.indexOf('async function enterCall()', createStart);
    const createBody = source.slice(createStart, createEnd);
    assert.ok(createBody.includes('const inviteParams = [`room=${roomId}`]'));
    assert.ok(createBody.includes('const hostParams = [`room=${roomId}`, `host`]'));
    assert.doesNotMatch(createBody, /hostParams.*proxy/);
    assert.doesNotMatch(createBody, /inviteParams\.push\(`host`\)/);

    const joinStart = source.indexOf('async function joinCall()');
    const joinEnd = source.indexOf('function restoreLoginAfterCallFailure()', joinStart);
    const joinBody = source.slice(joinStart, joinEnd);
    assert.ok(joinBody.includes('const linkParams = [`room=${callInfo.roomId}`]'));
    assert.doesNotMatch(joinBody, /linkParams\.push\(`host`\)/);

    const copyStart = source.indexOf('function copyRoomLink()');
    const copyEnd = source.indexOf('function startCallTimer()', copyStart);
    const copyBody = source.slice(copyStart, copyEnd);
    assert.ok(copyBody.includes('const linkParams = [`room=${callInfo.roomId}`]'));
    assert.doesNotMatch(copyBody, /linkParams\.push\(`host`\)/);
});

test('room passwords are not persisted and display names are not injected as HTML', () => {
    const saveStart = source.indexOf('function saveToLocalStorage()');
    const saveEnd = source.indexOf('function populatePreviousRooms()', saveStart);
    assert.ok(saveStart >= 0 && saveEnd > saveStart);
    const saveBody = source.slice(saveStart, saveEnd);
    assert.doesNotMatch(saveBody, /password/i);
    assert.doesNotMatch(source, /userInfoDisplay\.innerHTML/);
});

test('call frame attempts invalidate stale callbacks and clear their timeout', () => {
    const loaderStart = source.indexOf('function loadCallFrame(');
    const loaderEnd = source.indexOf('function ', loaderStart + 12);
    const loaderBody = source.slice(loaderStart, loaderEnd);
    assert.match(loaderBody, /attemptId !== callAttemptId/);
    assert.match(loaderBody, /clearIframeLoadTimeout\(\)/);
    assert.match(source, /function restoreLoginAfterCallFailure\(\)[\s\S]*?clearIframeLoadTimeout\(\)/);
});


test('host entry waits for the VDO.Ninja room handshake, not iframe load alone', () => {
    const preloadStart = source.indexOf('function preloadHostCallFrame(');
    const preloadEnd = source.indexOf('function failHostFramePreload(', preloadStart);
    const preloadBody = source.slice(preloadStart, preloadEnd);
    assert.ok(preloadStart >= 0 && preloadEnd > preloadStart);
    assert.match(preloadBody, /hostFrameSignalingTimeout/);
    assert.doesNotMatch(preloadBody, /enterButton\.disabled = false/);
    assert.match(source, /function markHostFrameReady\(\)[\s\S]*?enterButton\.disabled = false/);
    assert.match(source, /event\.origin !== SERVER_ORIGIN/);
    assert.match(source, /event\.source !== iframe\.contentWindow/);
    assert.match(source, /case 'director-connected'/);
});

test('guest iframe load is distinct from room-entry acknowledgement', () => {
    const loaderStart = source.indexOf('function loadCallFrame(');
    const loaderEnd = source.indexOf('window.addEventListener(\'message\'', loaderStart);
    const loaderBody = source.slice(loaderStart, loaderEnd);
    assert.ok(loaderStart >= 0 && loaderEnd > loaderStart);
    assert.match(loaderBody, /callConnectionTimeout/);
    assert.match(loaderBody, /45000/);
    assert.doesNotMatch(loaderBody, /startCallTimer\(\)/);
    assert.match(source, /case 'joining-room'/);
    assert.match(source, /completeGuestRoomJoin\(/);
});

test('call readiness timers are cleared during reset and failure cleanup', () => {
    assert.match(source, /function clearConnectionTimeouts\(\)[\s\S]*?hostFramePreloadTimeout/);
    assert.match(source, /function restoreLoginAfterCallFailure\(\)[\s\S]*?clearConnectionTimeouts\(\)/);
    assert.match(source, /function resetVideoFrame\(\)[\s\S]*?clearConnectionTimeouts\(\)/);
});
