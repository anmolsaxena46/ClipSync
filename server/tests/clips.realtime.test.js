// The clips controller must emit to the signed-in user's room only (no database: the Clip model is faked).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/clipsync_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { io: connect } = require('socket.io-client');

const ID_A = '64b000000000000000000001';
const ID_B = '64b000000000000000000002';
const CLIP_ID = '64b0000000000000000000c1';

// Replace the Mongoose model with an in-memory fake before the controller loads it.
const clipPath = require.resolve('../src/models/Clip');
const record = (extra = {}) => ({
  _id: CLIP_ID, userId: ID_A, title: 'Hello', contentType: 'note', language: 'PlainText',
  content: 'hello world', contentSize: 11, isPinned: false, ...extra,
});
const wrap = (rec) => ({
  ...rec,
  save: async () => {},
  toJSON() { const { save, toJSON, _id, ...rest } = this; return { id: String(_id), ...rest }; }, // eslint-disable-line no-unused-vars
});
const fakeClip = {
  countDocuments: async () => 0,
  create: async (data) => wrap({ ...record(), ...data, _id: CLIP_ID }),
  findOne: async () => wrap(record()),
  findOneAndDelete: async () => ({ _id: CLIP_ID }),
};
require.cache[clipPath] = { id: clipPath, filename: clipPath, loaded: true, exports: fakeClip };

const { createSocketServer } = require('../src/services/realtime');
const { signToken } = require('../src/utils/token');
const controller = require('../src/controllers/clips.controller');

const USERS = { [ID_A]: { _id: ID_A, role: 'Student', status: 'Active' }, [ID_B]: { _id: ID_B, role: 'Student', status: 'Active' } };
let httpServer; let io; let url; const open = [];

test.before(async () => {
  httpServer = http.createServer();
  io = createSocketServer(httpServer, { loadUser: async (id) => USERS[id] || null });
  await new Promise((r) => httpServer.listen(0, r));
  url = `http://127.0.0.1:${httpServer.address().port}`;
});
test.after(async () => { open.forEach((s) => s.close()); await io.close(); });

const client = (id, deviceId) => {
  const s = connect(url, { auth: { token: signToken(USERS[id]), deviceId }, reconnection: false, forceNew: true, transports: ['websocket'] });
  open.push(s);
  return s;
};
const ready = (s) => new Promise((res, rej) => { s.once('connect', res); s.once('connect_error', rej); });
const silence = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const collect = (s, ev) => { const got = []; s.on(ev, (p) => got.push(p)); return got; };

const reqFor = (id, extra = {}) => ({ user: { _id: id, autoPurgePrefs: {} }, app: { get: (k) => (k === 'io' ? io : undefined) }, params: {}, body: {}, ...extra });
const resStub = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });

test('create, update and delete emit to the owner\'s devices and to nobody else', async () => {
  const a1 = client(ID_A, 'device-aaaaaaaa');
  const a2 = client(ID_A, 'device-bbbbbbbb');
  const b = client(ID_B, 'device-cccccccc');
  await Promise.all([ready(a1), ready(a2), ready(b)]);
  const ev = { a1: { added: collect(a1, 'clip-added'), updated: collect(a1, 'clip-updated'), deleted: collect(a1, 'clip-deleted') },
               a2: { added: collect(a2, 'clip-added') }, b: { added: collect(b, 'clip-added'), updated: collect(b, 'clip-updated'), deleted: collect(b, 'clip-deleted') } };

  const res1 = resStub();
  await controller.createClip(reqFor(ID_A, { body: { content: 'hello world' } }), res1);
  assert.equal(res1.code, 201);
  const res2 = resStub();
  await controller.updateClip(reqFor(ID_A, { params: { id: CLIP_ID }, body: { title: 'Renamed' } }), res2);
  const res3 = resStub();
  await controller.deleteClip(reqFor(ID_A, { params: { id: CLIP_ID } }), res3);
  await silence();

  assert.equal(ev.a1.added.length, 1);
  assert.equal(ev.a1.added[0].clip.id, CLIP_ID);
  const restJson = JSON.parse(JSON.stringify(res1.body)); // what Express would send
  assert.deepEqual(ev.a1.added[0], restJson, 'the event carries exactly what the REST call returned');
  assert.equal(ev.a2.added.length, 1, 'the owner\'s other device gets it too');
  assert.equal(ev.a1.updated[0].clip.title, 'Renamed');
  assert.deepEqual(ev.a1.deleted, [{ id: CLIP_ID }]);
  assert.equal(ev.b.added.length + ev.b.updated.length + ev.b.deleted.length, 0, 'another user receives nothing');
});

test('controllers still work when sockets are not attached (no io)', async () => {
  const res = resStub();
  const req = reqFor(ID_A, { body: { content: 'x' } });
  req.app = { get: () => undefined };
  await controller.createClip(req, res);
  assert.equal(res.code, 201);
});
