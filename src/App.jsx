import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute, getRoleDashboardPath } from './components/auth/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboard from './pages/AdminDashboard';
import OrganizerDashboard from './pages/OrganizerDashboard';
import ParticipantDashboard from './pages/ParticipantDashboard';
import CreateEventPage from './pages/CreateEventPage';
import EventWorkspacePage from './pages/EventWorkspacePage';
import PublicRegistrationPage from './pages/PublicRegistrationPage';
import JudgePage, { JudgeAcceptPage } from './pages/JudgePage';
import { PublicResultsPage } from './components/events/ResultsWorkspace';
import { CertificateClaimPage, CertificateVerificationPage } from './components/events/CertificatesWorkspace';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

/**
 * Resets window scroll position to the top on route transitions
 */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

/**
 * Intelligently redirects /dashboard to the authenticated user's verified role-specific workspace.
 * Fails closed to /login if role is invalid or unassigned.
 */
function DashboardRedirect() {
  const { user } = useAuth();
  const target = getRoleDashboardPath(user?.role);
  if (!target) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={target} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/register/:slug" element={<PublicRegistrationPage />} />
          <Route path="/judge/accept" element={<JudgeAcceptPage />} />
          <Route path="/results/:slug" element={<PublicResultsPage />} />
          <Route path="/verify/:publicId" element={<CertificateVerificationPage />} />
          <Route path="/certificates/claim" element={<CertificateClaimPage />} />
          <Route path="/judge" element={<ProtectedRoute><JudgePage /></ProtectedRoute>} />
          <Route path="/judge/events/:id" element={<ProtectedRoute><JudgePage /></ProtectedRoute>} />
          {/* Public Marketing & Auth Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Role-Specific Protected Workspaces */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/organizer"
            element={
              <ProtectedRoute allowedRoles={['organizer']}>
                <OrganizerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/create"
            element={
              <ProtectedRoute allowedRoles={['organizer']}>
                <CreateEventPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute allowedRoles={['organizer']}>
                <ErrorBoundary>
                  <EventWorkspacePage />
                </ErrorBoundary>
              </ProtectedRoute>
            }
          />
          <Route
            path="/participant"
            element={
              <ProtectedRoute allowedRoles={['participant']}>
                <ParticipantDashboard />
              </ProtectedRoute>
            }
          />

          {/* Unified /dashboard router redirect */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardRedirect />
              </ProtectedRoute>
            }
          />

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
