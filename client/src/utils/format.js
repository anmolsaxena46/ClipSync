export function timeAgo(dateLike) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(dateLike).getTime()) / 1000));
  if (s < 45) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(dateLike).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export function expiresIn(dateLike) {
  if (!dateLike) return null;
  const ms = new Date(dateLike).getTime() - Date.now();
  if (ms <= 0) return 'expiring';
  const d = Math.ceil(ms / 86400000);
  return d <= 1 ? 'expires <1d' : `expires in ${d}d`;
}

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';

export const LANG_BADGES = { JavaScript: 'JS', Python: 'PY', SQL: 'SQL', HTML: 'HTML' };

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function describeDevice() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'this device';
  return `${browser} on ${os}`;
}
