import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';

const AuthContext = createContext(null);

/**
 * Authentication Provider managing organizer session state,
 * loading transitions, and authentication methods.
 */
export function AuthProvider({ children }) {
  const [organizer, setOrganizer] = useState(null);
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
      if (data?.success && data?.organizer) {
        setOrganizer(data.organizer);
      } else {
        setOrganizer(null);
      }
    } catch (err) {
      // 401 is expected when the visitor has no active session
      setOrganizer(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  /**
   * Logs in with email and password, verifies session, and updates state.
   */
  const login = async ({ email, password }) => {
    setAuthError(null);
    const loginResponse = await authApi.login({ email, password });

    // Call /api/auth/me to independently verify the established session
    try {
      const meResponse = await authApi.getMe();
      setOrganizer(meResponse.organizer);
      return meResponse.organizer;
    } catch {
      setOrganizer(loginResponse.organizer);
      return loginResponse.organizer;
    }
  };

  /**
   * Registers a new organizer account.
   * Does not auto-authenticate; returns response so caller can navigate to login.
   */
  const signup = async ({ name, email, password, confirmPassword }) => {
    setAuthError(null);
    return authApi.signup({ name, email, password, confirmPassword });
  };

  /**
   * Calls backend logout to invalidate server session, clears cookies, and resets state.
   */
  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setOrganizer(null);
    }
  };

  const value = {
    organizer,
    isAuthenticated: Boolean(organizer),
    isLoading,
    authError,
    setAuthError,
    login,
    signup,
    logout,
    checkSession,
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

