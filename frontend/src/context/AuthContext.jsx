import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { subscribeToData } from '../services/dataEvents';

/**
 * Who is logged in, and the actions to log in / register / log out.
 *
 *   const { user, role, login, logout } = useAuth();
 *
 * `user` is null when nobody is logged in.
 */

const AuthContext = createContext(null);

/** Where each role lands after logging in. */
export const ROLE_HOME = { farmer: '/farmer', owner: '/owner' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setUser(await authService.getCurrentUser());
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    // Profile changes (this or another tab) should reach this session too.
    return subscribeToData(['users'], refresh);
  }, [refresh]);

  const login = useCallback(async (credentials) => {
    const loggedIn = await authService.login(credentials);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const loginAsDemo = useCallback(async (role) => {
    const loggedIn = await authService.loginAsDemo(role);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (data) => {
    const created = await authService.register(data);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const updated = await authService.updateProfile(changes);
    setUser(updated);
    return updated;
  }, []);

  const updatePreferences = useCallback(async (changes) => {
    const updated = await authService.updatePreferences(changes);
    setUser(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      preferences: user?.preferences ?? null,
      loading,
      login,
      loginAsDemo,
      register,
      logout,
      updateProfile,
      updatePreferences,
      refresh,
    }),
    [user, loading, login, loginAsDemo, register, logout, updateProfile, updatePreferences, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
