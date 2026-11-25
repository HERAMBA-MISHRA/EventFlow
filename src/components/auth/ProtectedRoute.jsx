import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EventFlowLoader } from '../ui/EventFlowLoader';

/**
 * Strict helper to determine dashboard path by verified user role.
 * Never silently defaults an unknown role to 'organizer'.
 */
export const getRoleDashboardPath = (role) => {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'participant':
      return '/participant';
    case 'organizer':
      return '/organizer';
    default:
      return null;
  }
};

/**
 * Route wrapper that enforces authentication and role-based authorization.
 * - Redirects unauthenticated visitors to /login.
 * - Redirects unauthorized roles to their own role dashboard.
 * - Displays branded loader during active session verification.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <EventFlowLoader variant="fullScreen" text="Verifying session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Role-based authorization guard
  if (allowedRoles && Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    const destination = getRoleDashboardPath(user.role);
    if (!destination) {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to={destination} replace />;
  }

  return children;
}

export default ProtectedRoute;
