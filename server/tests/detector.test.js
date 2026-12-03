const test = require('node:test');
const assert = require('node:assert/strict');
const { detect, detectLanguage } = require('../src/services/detector');

test('detects URLs as links and extracts domain', () => {
  const d = detect('https://www.react.dev/learn');
  assert.equal(d.contentType, 'link');
  assert.equal(d.domain, 'react.dev');
  assert.equal(d.title, 'react.dev');
});

test('text containing a URL plus words is a note, not a link', () => {
  assert.equal(detect('check this out https://react.dev').contentType, 'note');
});

test('non-http protocols are not links', () => {
  assert.notEqual(detect('javascript:alert(1)').contentType, 'link');
  assert.notEqual(detect('ftp://example.com/file').contentType, 'link');
});

test('detects the four prototype languages', () => {
  assert.equal(detectLanguage("async function fetchData() {\n  const res = await fetch('/api/data');\n  return res.json();\n}"), 'JavaScript');
  assert.equal(detectLanguage('import pandas as pd\n\ndef process_data(file_path):\n    df = pd.read_csv(file_path)\n    return df.describe()'), 'Python');
  assert.equal(detectLanguage("SELECT u.user_id, a.event_name\nFROM users u\nJOIN activity_log a ON u.id = a.user_id\nWHERE a.created_at >= NOW();"), 'SQL');
  assert.equal(detectLanguage('<nav class="navbar">\n  <div class="logo">ClipSync</div>\n</nav>'), 'HTML');
});

test('plain prose is a note', () => {
  const d = detect('Remember to buy milk and call the library about the group study room.');
  assert.equal(d.contentType, 'note');
  assert.equal(d.language, 'PlainText');
});

test('language badge mapping', () => {
  assert.equal(detect("const x = 5;\nconsole.log(x);").langBadge, 'JS');
  assert.equal(detect('hello there friend').langBadge, 'TXT');
});

test('hints: link hint with a non-URL throws 400; note hint forces note', () => {
  assert.throws(() => detect('not a url', { contentType: 'link' }), (e) => e.status === 400);
  assert.equal(detect('SELECT * FROM users', { contentType: 'note' }).contentType, 'note');
});

test('code hint keeps the supplied language', () => {
  const d = detect('whatever', { contentType: 'code', language: 'Rust' });
  assert.equal(d.language, 'Rust');
});

test('long note titles are truncated', () => {
  const d = detect('word '.repeat(30));
  assert.ok(d.title.length <= 41);
});
