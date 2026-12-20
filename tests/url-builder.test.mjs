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

test('host and guest URLs both omit proxy while preserving host privilege', () => {
    const host = new URL(buildCallUrl(['proxy', 'room=host-room', 'host']));
    const guest = new URL(buildCallUrl(['room=guest-room']));
    assert.equal(host.searchParams.has('proxy'), false);
    for (const url of [host, guest]) assert.equal(url.searchParams.has('wss'), false);
    assert.equal(guest.searchParams.has('proxy'), false);
    assert.equal(host.searchParams.has('host'), true);
    assert.equal(host.searchParams.get('room'), 'host-room');
    assert.equal(host.searchParams.has('host'), true);
    assert.equal(guest.searchParams.has('host'), false);
    assert.equal(guest.searchParams.get('room'), 'guest-room');
});

test('URL builder strips proxy and wss even when a caller supplies them', () => {
    const result = new URL(buildCallUrl(['proxy', 'proxy=', 'wss=wss%3A%2F%2Fexample.test%2Fws', 'room=proxy-free-room', 'host']));
    assert.equal(result.searchParams.has('proxy'), false);
    assert.equal(result.searchParams.has('wss'), false);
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
