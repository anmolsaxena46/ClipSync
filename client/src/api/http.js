import axios from 'axios';

const TOKEN_KEY = 'clipsync_token';

// Decision D3: JWT is sent as a Bearer token and kept in localStorage.
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* storage unavailable */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AuthContext registers a handler here so an expired/suspended session logs the user out cleanly.
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
// The socket layer uses this when the server rejects its handshake (expired token, suspended account).
export const triggerUnauthorized = (code) => onUnauthorized(code);

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isCredentialCall = url.startsWith('/auth/login') || url.startsWith('/auth/register');
    const code = err.response?.data?.code;
    if (!isCredentialCall && (err.response?.status === 401 || code === 'SUSPENDED')) onUnauthorized(code);
    return Promise.reject(err);
  }
);

// Turns any axios error into a short, user-facing message.
export function errMessage(err, fallback = 'Something went wrong') {
  const data = err.response?.data;
  if (data?.details?.[0]?.message) return data.details[0].message;
  if (data?.error) return data.error;
  if (err.request && !err.response) return 'Cannot reach the server. Is the backend running?';
  return fallback;
}

export default http;
