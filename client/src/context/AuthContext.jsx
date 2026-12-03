import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { authApi } from '../api';
import { tokenStore, setUnauthorizedHandler } from '../api/http';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(tokenStore.get())); // true while validating a saved token

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Restore the session on page load.
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi.me().then((d) => setUser(d.user)).catch(() => tokenStore.clear()).finally(() => setBooting(false));
  }, []);

  // Expired token or suspended account mid-session: log out and explain why.
  useEffect(() => {
    setUnauthorizedHandler((code) => {
      if (!tokenStore.get()) return;
      logout();
      toast.error(code === 'SUSPENDED' ? 'Your account has been suspended.' : 'Session expired. Please sign in again.');
    });
  }, [logout, toast]);

  const login = useCallback(async (body) => {
    const d = await authApi.login(body);
    tokenStore.set(d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (body) => {
    const d = await authApi.register(body);
    tokenStore.set(d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({ user, booting, login, register, logout, setUser, isAdmin: user?.role === 'Admin' }),
    [user, booting, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
