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
test('encodes WSS and room parameters using URLSearchParams', () => {
    const result = new URL(buildCallUrl(['room=room-123', 'p=a&b', 'minipreview']));
    assert.equal(result.origin, 'https://server.remotevm.ir');
    assert.equal(result.searchParams.get('wss'), 'wss://vdo-signaling-relay-v2.hucanna-shop.workers.dev/ws');
    assert.equal(result.searchParams.get('room'), 'room-123');
    assert.equal(result.searchParams.get('p'), 'a&b');
    assert.equal(result.searchParams.has('minipreview'), true);
});

test('host-only flags are absent from guest invitation parameters', () => {
    const result = new URL(buildCallUrl(['room=guest-room']));
    assert.equal(result.searchParams.has('host'), false);
    assert.equal(result.searchParams.has('proxy'), false);
});

test('host URL parameters remain representable', () => {
    const result = new URL(buildCallUrl(['proxy', 'room=host-room', 'host']));
    assert.equal(result.searchParams.has('proxy'), true);
    assert.equal(result.searchParams.has('host'), true);
    assert.equal(result.searchParams.get('room'), 'host-room');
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

test('invitation generation uses guest parameters rather than host privileges', () => {
    const createStart = source.indexOf('async function createCall()');
    const createEnd = source.indexOf('async function enterCall()', createStart);
    const createBody = source.slice(createStart, createEnd);
    assert.match(createBody, /const inviteParams = \[\`room=\$\{roomId\}\`\]/);
    assert.doesNotMatch(createBody, /inviteParams\.push\(\`host\`\)/);
    assert.doesNotMatch(createBody, /inviteParams\.push\(\`proxy\`\)/);
});
