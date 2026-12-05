import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { tokenStore, triggerUnauthorized } from '../api/http';
import { useAuth } from './AuthContext.jsx';
import { getDeviceId } from '../utils/device';
import { describeDevice } from '../utils/format';

// status: 'idle' (signed out) | 'connecting' | 'connected' | 'reconnecting'
// resyncKey increases after every RE-connect so the dashboard can refetch what it missed while offline.
const SocketContext = createContext({ socket: null, status: 'idle', devices: [], deviceId: '', resyncKey: 0 });

// Production: the socket server is the API's origin. Development: same origin, proxied by Vite.
function socketUrl() {
  const api = import.meta.env.VITE_API_URL;
  if (!api) return undefined;
  try { return new URL(api).origin; } catch { return undefined; }
}

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const deviceId = useMemo(() => getDeviceId(), []);
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('idle');
  const [devices, setDevices] = useState([]);
  const [resyncKey, setResyncKey] = useState(0);

  // One connection per signed-in user. Logging out (userId becomes null) closes it.
  useEffect(() => {
    if (!userId) return undefined;

    // The token is read again on every (re)connect attempt, so a reconnect never uses a stale one.
    const s = io(socketUrl(), {
      auth: (cb) => cb({ token: tokenStore.get(), deviceId, label: describeDevice() }),
    });
    let everConnected = false;
    setStatus('connecting');

    s.on('connect', () => {
      setStatus('connected');
      if (everConnected) setResyncKey((k) => k + 1);
      everConnected = true;
    });
    s.on('disconnect', (reason) => {
      setStatus('reconnecting');
      setDevices([]);
      // The server closed it (account suspended, token expired). Try once more: a rejection is handled below.
      if (reason === 'io server disconnect') s.connect();
    });
    s.on('connect_error', (err) => {
      const code = err?.data?.code;
      if (code === 'SUSPENDED' || code === 'UNAUTHORIZED') triggerUnauthorized(code); // signs out with a message
      else setStatus('reconnecting'); // server unreachable: socket.io keeps retrying by itself
    });
    s.on('devices', (p) => setDevices(Array.isArray(p?.devices) ? p.devices : []));

    setSocket(s);
    return () => {
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setStatus('idle');
      setDevices([]);
    };
  }, [userId, deviceId]);

  const value = useMemo(() => ({ socket, status, devices, deviceId, resyncKey }), [socket, status, devices, deviceId, resyncKey]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);
