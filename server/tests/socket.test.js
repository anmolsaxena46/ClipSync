// Socket.io rules (no database: the user lookup is replaced by an in-memory fake).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/clipsync_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const jwt = require('jsonwebtoken');
const { io: connect } = require('socket.io-client');
const { createSocketServer, emitToUser, disconnectUser, socketCount } = require('../src/services/realtime');
const { signToken } = require('../src/utils/token');

const USERS = {
  u1: { _id: 'u1', role: 'Student', status: 'Active' },
  u2: { _id: 'u2', role: 'Student', status: 'Active' },
  u3: { _id: 'u3', role: 'Student', status: 'Suspended' },
};
const tokenFor = (id) => signToken(USERS[id] || { _id: id, role: 'Student' });

let httpServer;
let io;
let url;
const open = [];

test.before(async () => {
  httpServer = http.createServer();
  io = createSocketServer(httpServer, { loadUser: async (id) => USERS[id] || null });
  await new Promise((r) => httpServer.listen(0, r));
  url = `http://127.0.0.1:${httpServer.address().port}`;
});

test.after(async () => {
  open.forEach((s) => s.close());
  await io.close();
});

function client(auth) {
  const s = connect(url, { auth, reconnection: false, forceNew: true, transports: ['websocket'] });
  s.deviceLists = []; // every "devices" push, recorded from the start (the first one can arrive right at connect)
  s.on('devices', (p) => s.deviceLists.push(p));
  open.push(s);
  return s;
}
const connected = (s) => new Promise((res, rej) => { s.once('connect', res); s.once('connect_error', rej); });
const rejected = (s) => new Promise((res, rej) => { s.once('connect_error', res); s.once('connect', () => rej(new Error('connected but should have been rejected'))); });
const waitFor = (s, event, pred = () => true, ms = 2000) =>
  new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error(`timed out waiting for "${event}"`)), ms);
    const handler = (payload) => { if (pred(payload)) { clearTimeout(timer); s.off(event, handler); res(payload); } };
    s.on(event, handler);
  });
const waitDevices = async (s, pred, ms = 2000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const hit = s.deviceLists.find(pred);
    if (hit) return hit;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error('timed out waiting for a matching device list');
};
const silence = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const collect = (s, event) => { const got = []; s.on(event, (p) => got.push(p)); return got; };

test('a connection without a token is rejected and not counted', async () => {
  const err = await rejected(client({}));
  assert.equal(err.message, 'Authentication required');
  assert.equal(err.data.code, 'UNAUTHORIZED');
  assert.equal(socketCount(io), 0);
});

test('invalid, forged and unknown-account tokens are rejected', async () => {
  assert.equal((await rejected(client({ token: 'not-a-jwt' }))).data.code, 'UNAUTHORIZED');
  const forged = jwt.sign({ sub: 'u1', role: 'Admin' }, 'some-other-secret-that-is-long-enough-xx');
  assert.equal((await rejected(client({ token: forged }))).data.code, 'UNAUTHORIZED');
  const ghost = await rejected(client({ token: tokenFor('nobody') }));
  assert.equal(ghost.message, 'Account no longer exists');
});

test('a Suspended user is rejected', async () => {
  const err = await rejected(client({ token: tokenFor('u3') }));
  assert.equal(err.data.code, 'SUSPENDED');
});

test('a user receives their own events on every device and never another user\'s', async () => {
  const a1 = client({ token: tokenFor('u1'), deviceId: 'device-aaaaaaaa' });
  const a2 = client({ token: tokenFor('u1'), deviceId: 'device-bbbbbbbb' });
  const b = client({ token: tokenFor('u2'), deviceId: 'device-cccccccc' });
  await Promise.all([connected(a1), connected(a2), connected(b)]);
  const gotA1 = collect(a1, 'clip-added');
  const gotA2 = collect(a2, 'clip-added');
  const gotB = collect(b, 'clip-added');

  emitToUser(io, 'u1', 'clip-added', { clip: { id: 'c1', title: 'private to u1' } });
  await silence();
  assert.equal(gotA1.length, 1);
  assert.equal(gotA2.length, 1);
  assert.equal(gotB.length, 0);

  emitToUser(io, 'u2', 'clip-added', { clip: { id: 'c2' } });
  await silence();
  assert.equal(gotB.length, 1);
  assert.equal(gotA1.length, 1);
});

test('a client cannot choose its room: spoofed ids and join requests are ignored', async () => {
  const sneaky = client({ token: tokenFor('u1'), deviceId: 'device-sneaky01', userId: 'u2', room: 'user:u2' });
  const victim = client({ token: tokenFor('u2'), deviceId: 'device-victim01' });
  await Promise.all([connected(sneaky), connected(victim)]);
  sneaky.emit('join', 'user:u2');
  sneaky.emit('join-room', { room: 'user:u2' });
  const gotSneaky = collect(sneaky, 'clip-deleted');
  const gotVictim = collect(victim, 'clip-deleted');
  await silence(100);

  emitToUser(io, 'u2', 'clip-deleted', { id: 'secret-clip' });
  await silence();
  assert.equal(gotVictim.length, 1);
  assert.equal(gotSneaky.length, 0);
});

test('the device list is pushed to the owner only, and updates on disconnect', async () => {
  const phone = client({ token: tokenFor('u1'), deviceId: 'device-phone001', label: 'Chrome on Android' });
  const other = client({ token: tokenFor('u2'), deviceId: 'device-other001', label: 'Firefox on Linux' });
  await Promise.all([connected(phone), connected(other)]);

  const laptop = client({ token: tokenFor('u1'), deviceId: 'device-laptop01', label: 'Edge on Windows' });
  const list = await waitDevices(phone, (p) => p.devices.some((d) => d.deviceId === 'device-laptop01'));
  const labels = list.devices.map((d) => d.label);
  assert.ok(labels.includes('Chrome on Android') && labels.includes('Edge on Windows'));
  assert.ok(!labels.includes('Firefox on Linux'), 'another user\'s device must never be listed');

  laptop.close();
  const after = await waitDevices(phone, (p) => p.devices.length > 0 && !p.devices.some((d) => d.deviceId === 'device-laptop01') && p === phone.deviceLists[phone.deviceLists.length - 1]);
  assert.ok(after.devices.some((d) => d.deviceId === 'device-phone001'));
  assert.ok(other.deviceLists.length > 0);
  assert.ok(other.deviceLists.every((p) => p.devices.every((d) => !['Chrome on Android', 'Edge on Windows'].includes(d.label))), 'u2 must never see u1\'s devices');
});

test('two tabs of one browser show as one device with a tab count', async () => {
  const t1 = client({ token: tokenFor('u1'), deviceId: 'device-sametab1', label: 'Safari on macOS' });
  const t2 = client({ token: tokenFor('u1'), deviceId: 'device-sametab1', label: 'Safari on macOS' });
  await Promise.all([connected(t1), connected(t2)]);
  const list = await waitDevices(t1, (p) => p.devices.find((d) => d.deviceId === 'device-sametab1')?.tabs === 2);
  assert.equal(list.devices.filter((d) => d.deviceId === 'device-sametab1').length, 1);
});

test('a malformed deviceId is replaced and the label is cleaned', async () => {
  const s = client({ token: tokenFor('u2'), deviceId: '<script>alert(1)</script>', label: 'Evil\u0007 label' });
  await connected(s);
  const list = await waitDevices(s, (p) => p.devices.some((d) => d.label === 'Evil label'));
  const dev = list.devices.find((d) => d.label === 'Evil label');
  assert.match(dev.deviceId, /^[A-Za-z0-9_-]{8,64}$/);
});

test('disconnectUser drops only that user\'s connections', async () => {
  const a = client({ token: tokenFor('u1'), deviceId: 'device-kicked01' });
  const b = client({ token: tokenFor('u2'), deviceId: 'device-kept0001' });
  await Promise.all([connected(a), connected(b)]);
  const gone = new Promise((r) => a.once('disconnect', r));
  disconnectUser(io, 'u1');
  assert.equal(await gone, 'io server disconnect');
  await silence(100);
  assert.equal(b.connected, true);
});

test('a connection ends when its token expires', async () => {
  const short = jwt.sign({ sub: 'u1', role: 'Student' }, process.env.JWT_SECRET, { expiresIn: 1 });
  const s = client({ token: short, deviceId: 'device-expiring' });
  await connected(s);
  const reason = await new Promise((r) => s.once('disconnect', r));
  assert.equal(reason, 'io server disconnect');
});
