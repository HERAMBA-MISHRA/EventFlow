import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute, getRoleDashboardPath } from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboard from './pages/AdminDashboard';
import SettingsPage from './pages/SettingsPage';
import CredentialRegistryPage from './pages/CredentialRegistryPage';
import OrganizerDashboard from './pages/OrganizerDashboard';
import ParticipantDashboard, { RegistrationClaimPage } from './pages/ParticipantDashboard';
import CreateEventPage from './pages/CreateEventPage';
import PublicRegistrationPage from './pages/PublicRegistrationPage';
import JudgePage from './pages/JudgePage';
import { PublicResultsPage } from './components/events/ResultsWorkspace';
import { CertificateClaimPage, CertificateVerificationPage } from './components/events/CertificatesWorkspace';
import { ErrorBoundary } from './components/ui/ErrorBoundary';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const EventWorkspacePage = lazy(() => import('./pages/EventWorkspacePage'));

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
        <ErrorBoundary>
          <Suspense fallback={<p className="p-6" role="status">Loading EventFlow?</p>}>
            <Routes>
              <Route path="/register/:slug" element={<PublicRegistrationPage />} />
              <Route path="/judge/accept" element={<JudgePage />} />
              <Route path="/results/:slug" element={<PublicResultsPage />} />
              <Route path="/verify" element={<CertificateVerificationPage />} />
              <Route path="/verify/:publicId" element={<CertificateVerificationPage />} />
              <Route path="/registrations/claim" element={<RegistrationClaimPage />} />
              <Route path="/certificates/claim" element={<CertificateClaimPage />} />
              <Route path="/judge" element={<JudgePage />} />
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

              <Route path="/admin/credentials" element={<ProtectedRoute allowedRoles={['admin']}><CredentialRegistryPage /></ProtectedRoute>} />

              <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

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
              <Route path="*" element={<main className="mx-auto max-w-xl space-y-4 p-6"><h1 className="text-2xl font-bold">Page not found</h1><p>Check the address or return to EventFlow.</p><Link className="underline" to="/">Go to EventFlow home</Link></main>} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}
