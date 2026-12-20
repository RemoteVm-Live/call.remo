import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/call-app.js', import.meta.url), 'utf8');
const helper = source.match(/const SERVER_URL = '[^']+';\s*const SIGNALING_URL = '[^']+';\s*function buildCallUrl\(params\) \{[\s\S]*?\n        \}/);

assert.ok(helper, 'buildCallUrl and its constants must exist in the application source');
const buildCallUrl = vm.runInNewContext(`${helper[0]}\nbuildCallUrl;`, { URL });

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
