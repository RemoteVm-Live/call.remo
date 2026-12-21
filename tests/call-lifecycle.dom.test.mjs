import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../assets/js/call-app.js', import.meta.url), 'utf8');

async function harness() {
  const dom = new JSDOM(html, { url: 'https://call.remotevm.ir/', runScripts: 'outside-only' });
  const w = dom.window;
  await new Promise(resolve => w.document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  let id = 0;
  w.confirm = () => true;
  w.setInterval = () => ++id;
  w.clearInterval = () => {};
  w.setTimeout = (fn, ms) => { const n = ++id; if (ms === 250) queueMicrotask(fn); return n; };
  w.clearTimeout = () => {};
  w.eval(app + `\n;Object.assign(window, { createCall, enterCall, joinCall, leaveCall, getSavedRooms, loadStoredData, populatePreviousRooms, debugCall: () => ({ hostFramePreloadState, callInfo, userInfo }) });`);
  w.loadStoredData();
  w.populatePreviousRooms();
  return { dom, w, d: w.document };
}
function loadFrame(w, d) {
  const frame = d.getElementById('mainVideoFrame');
  assert.ok(frame);
  frame.dispatchEvent(new w.Event('load'));
}
async function exitCall(w) {
  await w.leaveCall();
  await new Promise(resolve => setImmediate(resolve));
}

test('host room can be entered, exited, restored from history and re-entered without refresh', async () => {
  const { dom, w, d } = await harness();
  d.getElementById('userName').value = 'HostUser';
  d.getElementById('roomId').value = 'hostroom123';
  d.getElementById('roomPassword').value = 'secret1';
  await w.createCall();
  loadFrame(w, d);
  await w.enterCall();
  assert.equal(d.getElementById('callContainer').classList.contains('active'), true, JSON.stringify(w.debugCall()));
  assert.equal(d.getElementById('userNameDisplay').textContent, 'HostUser');
  await exitCall(w);
  d.querySelector('#actionSelection .action-btn').click();
  const history = d.querySelector('#previousCreateRooms .previous-room');
  assert.ok(history);
  history.click();
  loadFrame(w, d);
  await w.enterCall();
  assert.equal(d.getElementById('userNameDisplay').textContent, 'HostUser');
  assert.ok(d.getElementById('userNameDisplay').isConnected);
  dom.window.close();
});

test('guest room can be joined, exited, restored from history and rejoined without refresh', async () => {
  const { dom, w, d } = await harness();
  d.getElementById('joinUserName').value = 'GuestUser';
  d.getElementById('joinRoomId').value = 'guestroom123';
  d.getElementById('joinRoomPassword').value = 'secret2';
  await w.joinCall();
  loadFrame(w, d);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(d.getElementById('userNameDisplay').textContent, 'GuestUser');
  await exitCall(w);
  d.querySelectorAll('#actionSelection .action-btn')[1].click();
  const history = d.querySelector('#previousJoinRooms .previous-room');
  assert.ok(history);
  history.click();
  await w.joinCall();
  loadFrame(w, d);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(d.getElementById('userNameDisplay').textContent, 'GuestUser');
  assert.ok(d.getElementById('userNameDisplay').isConnected);
  dom.window.close();
});

test('saved host and guest URLs are reconstructed from canonical fields', async () => {
  const { dom, w } = await harness();
  w.localStorage.setItem('savedRooms', JSON.stringify({ version: 2, rooms: [{
    roomId: 'canonical123', name: 'Tester', password: 'pw1234', miniPreview: true, role: 'host',
    hostLink: 'https://server.online-exam.ir/?room=wrong',
    guestLink: 'https://server.online-exam.ir/?room=wrong&host'
  }] }));
  const room = w.getSavedRooms()[0];
  const host = new URL(room.hostLink), guest = new URL(room.guestLink);
  assert.equal(host.searchParams.get('room'), 'canonical123');
  assert.equal(host.searchParams.has('host'), true);
  assert.equal(host.searchParams.get('p'), 'pw1234');
  assert.equal(guest.searchParams.get('room'), 'canonical123');
  assert.equal(guest.searchParams.has('host'), false);
  dom.window.close();
});
