// API tests that do not need a database: health, validation, and auth guards.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/clipsync_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');

test('GET /api/health', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown route returns JSON 404', async () => {
  const res = await request(app).get('/api/nope');
  assert.equal(res.status, 404);
});

test('register validates input before touching the DB', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: '', email: 'bad', password: '123' });
  assert.equal(res.status, 400);
  const fields = res.body.details.map((d) => d.field).sort();
  assert.deepEqual(fields, ['email', 'name', 'password']);
});

test('login validates input', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'a@b.co' });
  assert.equal(res.status, 400);
});

test('clips routes require a token', async () => {
  for (const [method, path] of [['get', '/api/clips'], ['post', '/api/clips'], ['delete', '/api/clips/abc'], ['get', '/api/clips/stats']]) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('admin and account routes require a token', async () => {
  for (const [method, path] of [
    ['get', '/api/admin/metrics'], ['get', '/api/admin/users'],
    ['patch', '/api/admin/users/abc/status'], ['post', '/api/admin/users/abc/reset-password'],
    ['post', '/api/auth/change-password'], ['patch', '/api/auth/me/preferences'],
  ]) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('garbage and wrongly-signed tokens are rejected', async () => {
  let res = await request(app).get('/api/clips').set('Authorization', 'Bearer not.a.token');
  assert.equal(res.status, 401);
  const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'Admin' }, 'y'.repeat(40));
  res = await request(app).get('/api/clips').set('Authorization', `Bearer ${forged}`);
  assert.equal(res.status, 401);
});

test('malformed JSON returns 400', async () => {
  const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
  assert.equal(res.status, 400);
});

test('PATCH /api/clips/:id requires a token', async () => {
  const res = await request(app).patch('/api/clips/abc').send({ title: 'x' });
  assert.equal(res.status, 401);
});
