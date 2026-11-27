import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const TOKEN_KEY = 'placement_token';
const AuthContext = createContext(null);

function setAuthHeader(token) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((token, nextUser) => {
    localStorage.setItem(TOKEN_KEY, token);
    setAuthHeader(token);
    setUser(nextUser);
    return nextUser;
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setAuthHeader(null);
    setUser(null);
  }, []);

  // Validates the stored token against GET /auth/me. Also used to refresh the user after edits.
  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    setAuthHeader(token);
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      return data.user;
    } catch (err) {
      // Only discard the token when the server says it is invalid; a network blip keeps it.
      if (err.response && (err.response.status === 401 || err.response.status === 403)) clearSession();
      else setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // If a token expires mid-session, any 401 from a protected call signs the user out.
  useEffect(() => {
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        const url = err.config?.url || '';
        const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');
        if (err.response?.status === 401 && !isAuthCall) clearSession();
        return Promise.reject(err);
      }
    );
    return () => api.interceptors.response.eject(id);
  }, [clearSession]);

  const login = useCallback(
    async (email, password, role) => {
      const { data } = await api.post('/auth/login', { email, password, role });
      return persistSession(data.token, data.user);
    },
    [persistSession]
  );

  // Student account claim: POST /auth/register ({ email, rollNumber, password })
  const claimAccount = useCallback(
    async ({ email, rollNumber, password }) => {
      const { data } = await api.post('/auth/register', { email, rollNumber, password });
      return persistSession(data.token, data.user);
    },
    [persistSession]
  );

  const logout = useCallback(() => clearSession(), [clearSession]);

  const value = useMemo(
    () => ({ user, loading, login, claimAccount, logout, refreshUser: fetchUser }),
    [user, loading, login, claimAccount, logout, fetchUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
