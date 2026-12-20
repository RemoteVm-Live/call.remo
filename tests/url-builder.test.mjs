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

test('encodes WSS, proxy, room and password parameters', () => {
    const result = new URL(buildCallUrl(['proxy', 'room=room-123', 'p=a&b', 'minipreview']));
    assert.equal(result.origin, 'https://server.remotevm.ir');
    assert.equal(result.searchParams.get('wss'), 'wss://vdo-signaling-relay-v2.hucanna-shop.workers.dev/ws');
    assert.equal(result.searchParams.has('proxy'), true);
    assert.equal(result.searchParams.get('room'), 'room-123');
    assert.equal(result.searchParams.get('p'), 'a&b');
    assert.equal(result.searchParams.has('minipreview'), true);
});

test('host URL includes proxy and host while guest URL includes proxy but not host', () => {
    const host = new URL(buildCallUrl(['proxy', 'room=host-room', 'host']));
    const guest = new URL(buildCallUrl(['proxy', 'room=guest-room']));
    for (const url of [host, guest]) {
        assert.equal(url.searchParams.has('proxy'), true);
        assert.equal(url.searchParams.get('wss'), signalingUrl[1]);
    }
    assert.equal(host.searchParams.has('host'), true);
    assert.equal(host.searchParams.get('room'), 'host-room');
    assert.equal(guest.searchParams.has('host'), false);
    assert.equal(guest.searchParams.get('room'), 'guest-room');
});

test('all generated guest links include proxy and never host privilege', () => {
    const createStart = source.indexOf('async function createCall()');
    const createEnd = source.indexOf('async function enterCall()', createStart);
    const createBody = source.slice(createStart, createEnd);
    assert.match(createBody, /const inviteParams = \[`proxy`, `room=\$\{roomId\}`\]/);
    assert.doesNotMatch(createBody, /inviteParams\.push\(`host`\)/);

    const joinStart = source.indexOf('async function joinCall()');
    const joinEnd = source.indexOf('function restoreLoginAfterCallFailure()', joinStart);
    const joinBody = source.slice(joinStart, joinEnd);
    assert.match(joinBody, /const linkParams = \[`proxy`, `room=\$\{callInfo\.roomId\}`\]/);
    assert.doesNotMatch(joinBody, /linkParams\.push\(`host`\)/);

    const copyStart = source.indexOf('function copyRoomLink()');
    const copyEnd = source.indexOf('function startCallTimer()', copyStart);
    const copyBody = source.slice(copyStart, copyEnd);
    assert.match(copyBody, /const linkParams = \[`proxy`, `room=\$\{callInfo\.roomId\}`\]/);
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
