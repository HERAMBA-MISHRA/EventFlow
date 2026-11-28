import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, request } from '../api/auth';

const AuthContext = createContext(null);

/**
 * Authentication Provider managing user session state across three roles:
 * - admin (Developer / Admin)
 * - organizer (Event Organizer)
 * - participant (Event Participant)
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  /**
   * Verifies current session against GET /api/auth/me.
   * Runs on initial app mount and after login/logout events.
   */
  const checkSession = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await authApi.getMe();
      const currentUser = data?.user || data?.organizer;
      if (data?.success && currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
    } catch {
      // 401 is expected when the visitor has no active session
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  /**
   * Logs in with email, password, and portal role, verifies session, and updates state.
   */
  const login = async ({ email, password, role }) => {
    setAuthError(null);
    await authApi.login({ email, password, role });
    try {
      const meResponse = await authApi.getMe();
      const verifiedUser = meResponse.user || meResponse.organizer;
      setUser(verifiedUser);
      return verifiedUser;
    } catch (error) {
      setUser(null);
      if (error.status === 401) throw new Error('Sign-in succeeded, but this browser could not keep the session. Check the site address and cookie settings.');
      throw error;
    }
  };

  /**
   * Registers a new account (organizer or participant).
   * Does not auto-authenticate; returns response so caller can navigate to login.
   */
  const signup = async ({ name, email, password, confirmPassword, role }) => {
    setAuthError(null);
    return authApi.signup({ name, email, password, confirmPassword, role });
  };

  /**
   * Calls backend logout to invalidate server session, clears cookies, and resets state.
   */
  const logout = async () => {
    await authApi.logout();
    setUser(null);
  };

  async function updateProfile(name) {
    const { user } = await request('/api/auth/me', { method: 'PATCH', body: { name } });
    setUser(user);
    return user;
  }

  const value = {
    user,
    organizer: user, // Backward compatibility alias
    role: user?.role || null,
    isAuthenticated: Boolean(user),
    isLoading,
    authError,
    setAuthError,
    login,
    signup,
    logout,
    checkSession,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to consume authentication context safely.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
