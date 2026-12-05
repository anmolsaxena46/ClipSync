// A stable id for this browser, kept in localStorage. The server uses it to list your devices
// (several tabs of one browser count as one device). It is not a secret and grants no access.
const KEY = 'clipsync_device_id';
const VALID = /^[A-Za-z0-9_-]{8,64}$/;

const randomId = () =>
  (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`).replace(/[^A-Za-z0-9_-]/g, '');

let fallbackId; // used only when localStorage is unavailable

export function getDeviceId() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && VALID.test(saved)) return saved;
    const id = randomId();
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return (fallbackId ||= randomId());
  }
}
