// Server-side auto-categorization (Decision D5: the server is the authority).
// Pure functions only, so they are easy to unit test without a database.
const HttpError = require('../utils/httpError');

const BADGES = { JavaScript: 'JS', Python: 'PY', SQL: 'SQL', HTML: 'HTML' };

// Returns a normalized URL object if `text` is a single http(s) URL, otherwise null.
function parseUrl(text) {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(t);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u : null;
  } catch {
    return null;
  }
}

function scoreLanguages(text) {
  const s = { JavaScript: 0, Python: 0, SQL: 0, HTML: 0 };
  const add = (lang, re, pts) => { if (re.test(text)) s[lang] += pts; };

  // JavaScript
  add('JavaScript', /\b(const|let|var)\s+\w+\s*=/, 2);
  add('JavaScript', /=>/, 1);
  add('JavaScript', /\bfunction\s*\w*\s*\(/, 2);
  add('JavaScript', /console\.\w+\(/, 3);
  add('JavaScript', /\b(require\(|module\.exports|export\s+(default|const|function))/, 2);
  add('JavaScript', /^import\s.+\sfrom\s+['"]/m, 3);
  add('JavaScript', /\b(await|async)\b/, 1);
  add('JavaScript', /;\s*$/m, 1);

  // Python
  add('Python', /^\s*def\s+\w+\(.*\)\s*:/m, 3);
  add('Python', /^\s*class\s+\w+.*:\s*$/m, 2);
  add('Python', /^import\s+\w+(\s+as\s+\w+)?\s*$/m, 2);
  add('Python', /^from\s+[\w.]+\s+import\s/m, 3);
  add('Python', /\bprint\(/, 1);
  add('Python', /^\s*(if|elif|else|for|while)\b.*:\s*$/m, 2);
  add('Python', /\bself\b/, 1);

  // SQL
  add('SQL', /^\s*select\b[\s\S]*\bfrom\b/i, 4);
  add('SQL', /^\s*insert\s+into\b/i, 4);
  add('SQL', /^\s*update\b[\s\S]*\bset\b/i, 4);
  add('SQL', /^\s*delete\s+from\b/i, 4);
  add('SQL', /^\s*(create|alter|drop)\s+table\b/i, 4);
  add('SQL', /\b(join|where|group\s+by|order\s+by)\b/i, 1);

  // HTML
  add('HTML', /<!doctype\s+html/i, 4);
  const tagRe = /<\/?(html|head|body|div|span|nav|ul|ol|li|a|p|h[1-6]|section|header|footer|main|script|style|button|input|form|table|img)\b[^>]*>/gi;
  const tags = text.match(tagRe) || [];
  if (tags.length >= 1) s.HTML += 2;
  if (tags.length >= 2) s.HTML += 1;
  if (/<\/[a-z][a-z0-9]*>/i.test(text)) s.HTML += 1;

  return s;
}

const CODE_THRESHOLD = 3;

function detectLanguage(text) {
  const scores = scoreLanguages(text);
  let best = null;
  for (const [lang, score] of Object.entries(scores)) {
    if (score >= CODE_THRESHOLD && (!best || score > best.score)) best = { lang, score };
  }
  return best ? best.lang : null;
}

function domainOf(url) {
  return url.hostname.replace(/^www\./, '');
}

function defaultTitle({ contentType, language, domain, content }) {
  if (contentType === 'link') return domain || 'Saved Link';
  if (contentType === 'code') return `${language === 'PlainText' ? 'Code' : language} snippet`;
  const firstLine = content.trim().split('\n')[0];
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine || 'Pasted Note';
}

/**
 * detect(content, { contentType, language })
 * - No hint: fully automatic (link, then code language, then note).
 * - Hint 'link' requires a valid http(s) URL, otherwise a 400 is thrown.
 * - Hint 'code' keeps the given/auto language; hint 'note' forces a note.
 */
function detect(content, hints = {}) {
  const { contentType: hint, language: langHint } = hints;
  const url = parseUrl(content);

  let contentType;
  if (hint === 'link') {
    if (!url) throw new HttpError(400, 'Content is not a valid http(s) URL', 'INVALID_URL');
    contentType = 'link';
  } else if (hint === 'code' || hint === 'note') {
    contentType = hint;
  } else if (url) {
    contentType = 'link';
  } else {
    contentType = detectLanguage(content) ? 'code' : 'note';
  }

  const result = { contentType, language: 'PlainText' };

  if (contentType === 'link') {
    result.url = url.href;
    result.domain = domainOf(url);
  } else if (contentType === 'code') {
    result.language = langHint || detectLanguage(content) || 'PlainText';
  }

  result.title = defaultTitle({ ...result, content });
  result.langBadge = BADGES[result.language] || 'TXT';
  return result;
}

module.exports = { detect, detectLanguage, parseUrl, BADGES };
