// Validation rules for editing a clip (no database needed).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/clipsync_test';
process.env.MAX_CLIP_BYTES = '100';

const test = require('node:test');
const assert = require('node:assert/strict');
const { updateSchema } = require('../src/controllers/clips.controller');

test('edit accepts title, content, or pin on their own', () => {
  assert.ok(updateSchema.safeParse({ title: 'New title' }).success);
  assert.ok(updateSchema.safeParse({ content: 'new text' }).success);
  assert.ok(updateSchema.safeParse({ isPinned: true }).success);
});

test('edit rejects an empty body, blank content, blank title and oversize content', () => {
  assert.equal(updateSchema.safeParse({}).success, false);
  assert.equal(updateSchema.safeParse({ content: '   ' }).success, false);
  assert.equal(updateSchema.safeParse({ title: '  ' }).success, false);
  assert.equal(updateSchema.safeParse({ content: 'a'.repeat(101) }).success, false);
});

test('edit ignores attempts to change type or expiry', () => {
  const r = updateSchema.safeParse({ title: 'ok', contentType: 'code', expiresAt: '2030-01-01' });
  assert.ok(r.success);
  assert.deepEqual(Object.keys(r.data), ['title']);
});
