import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EventFlowLoader } from '../ui/EventFlowLoader';

/**
 * Route wrapper that redirects unauthenticated users to /login.
 * Displays a branded loader while the initial session verification is pending.
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <EventFlowLoader variant="fullScreen" text="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

export default ProtectedRoute;

