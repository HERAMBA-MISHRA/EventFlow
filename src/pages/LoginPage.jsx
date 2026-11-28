import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, AlertCircle, ShieldAlert, Lock, LogOut } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/auth';
import { getRoleDashboardPath } from '../components/auth/ProtectedRoute';

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, login, logout } = useAuth();

  // Initialize selected role from navigation state or default to 'organizer'
  const initialRole = location.state?.role || 'organizer';
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [forgotPasswordNotice, setForgotPasswordNotice] = useState(false);

  useEffect(() => {
    if (location.state?.role) {
      setSelectedRole(location.state.role);
    }
  }, [location.state]);

  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleRoleTabClick = (role) => {
    setSelectedRole(role);
    setApiError(null);
    setErrors({});
  };

  const handleSignOutToSwitch = async () => {
    try {
      setIsSigningOut(true);
      await logout();
      setEmail('');
      setPassword('');
      setErrors({});
      setApiError(null);
    } catch (err) {
      console.error('Sign-out error:', err);
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setApiError(null);

    const trimmedEmail = email.trim();
    const newErrors = {};

    // Validate role
    if (!selectedRole || !['admin', 'organizer', 'participant'].includes(selectedRole)) {
      newErrors.role = 'Please select a valid sign-in portal.';
    }

    // Validate email
    if (!trimmedEmail) {
      newErrors.email = 'Email address is required.';
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    // Validate password
    if (!password) {
      newErrors.password = 'Password is required.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const authenticatedUser = await login({
        email: trimmedEmail,
        password,
        role: selectedRole,
      });

      // Strictly determine dashboard using server-verified user role
      const serverVerifiedRole = authenticatedUser?.role;
      const targetDashboard = getRoleDashboardPath(serverVerifiedRole);

      if (!targetDashboard) {
        throw new Error(`Invalid role [${serverVerifiedRole}] returned by server. Access cannot be granted.`);
      }

      // Check if from location is role-appropriate
      const requestedFrom = location.state?.from?.pathname;
      const isFromValid = requestedFrom && requestedFrom.startsWith(`/${serverVerifiedRole}`);

      navigate(isFromValid ? requestedFrom : targetDashboard, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ROLE_MISMATCH') {
          const actual = err.actualRole || 'different role';
          setApiError({
            type: 'roleMismatch',
            title: 'Role Portal Mismatch',
            message: `This account is registered as an ${actual}. Please switch to the ${actual.charAt(0).toUpperCase() + actual.slice(1)} tab above to sign in.`,
            suggestedRole: actual,
          });
        } else if (err.status === 429) {
          setApiError({
            type: 'rateLimit',
            title: 'Too Many Attempts',
            message: 'Too many login attempts have been made. Please wait 15 minutes before trying again.',
          });
        } else if (err.status === 401) {
          setApiError({
            type: 'credentials',
            title: 'Authentication Failed',
            message: 'Invalid email or password. Please verify your credentials and try again.',
          });
        } else {
          setApiError({
            type: 'general',
            title: 'Unable to Sign In',
            message: err.message || 'An unexpected error occurred. Please try again.',
          });
        }
      } else {
        setApiError({
          type: 'general',
          title: 'Authentication Error',
          message: err.message || 'Unable to complete sign-in. Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleLabels = {
    organizer: 'Event Organizer',
    participant: 'Event Participant',
    admin: 'Developer / Admin',
  };

  // Active Session Guard on Login Page
  if (isAuthenticated && user) {
    const currentDashboard = getRoleDashboardPath(user.role);

    return (
      <AuthLayout
        brandingTitle="Active session detected."
        brandingSubtitle="You are already authenticated. You can return to your dashboard or sign out to authenticate with different credentials."
        title="Existing Session Active"
        subtitle={`Signed in as ${user.name} (${user.role})`}
        isSignup={false}
      >
        <div className="p-6 bg-brand-surface rounded-3xl border border-brand-border shadow-xs text-left space-y-5 animate-in fade-in-50 duration-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#091B39] text-white flex items-center justify-center font-bold text-sm shrink-0">
              {user.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-brand-text truncate">{user.name}</h3>
              <p className="text-xs text-brand-muted font-mono truncate">{user.email}</p>
            </div>
            <Badge variant="primary" size="sm" className="ml-auto capitalize shrink-0">
              {user.role}
            </Badge>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-xs text-brand-muted leading-relaxed">
            Your browser currently holds an authenticated session for this workspace. To switch to a different account or role portal, sign out below.
          </div>

          <div className="space-y-2.5 pt-2">
            {currentDashboard && (
              <Link to={currentDashboard} className="block w-full">
                <Button variant="primary" size="lg" className="w-full">
                  Return to My Dashboard
                </Button>
              </Link>
            )}

            <Button
              variant="outline"
              size="lg"
              icon={LogOut}
              disabled={isSigningOut}
              onClick={handleSignOutToSwitch}
              className="w-full border-brand-border text-brand-text hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              {isSigningOut ? 'Signing out...' : 'Sign Out & Use Different Account'}
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      brandingTitle="Welcome back to the flow."
      brandingSubtitle="Pick up right where you left off — orchestrate participants, judge rubrics, and automated certificates from one unified command workspace."
      title="Sign in to EventFlow"
      subtitle="Select your portal and enter your credentials."
      isSignup={false}
    >
      {/* Role Selection Tabs */}
      <div className="mb-6 space-y-2 text-left">
        <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
          Sign In Portal
        </label>

        <div className="grid grid-cols-3 gap-2 p-1.5 bg-brand-bg rounded-2xl border border-brand-border">
          <button
            type="button"
            onClick={() => handleRoleTabClick('organizer')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'organizer'
                ? 'bg-brand-surface text-brand-accent shadow-xs border border-brand-border'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <span>Organizer</span>
            <span className="text-[0.625rem] font-normal text-brand-muted hidden sm:block">
              Host Portal
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabClick('participant')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'participant'
                ? 'bg-brand-surface text-brand-text shadow-xs border border-brand-border'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <span>Participant</span>
            <span className="text-[0.625rem] font-normal text-brand-muted hidden sm:block">
              Student Portal
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabClick('admin')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'admin'
                ? 'bg-brand-surface text-rose-700 shadow-xs border border-brand-border'
                : 'text-brand-muted hover:text-brand-text'
            }`}
          >
            <span>Admin</span>
            <span className="text-[0.625rem] font-normal text-brand-muted hidden sm:block">
              Developer
            </span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        
        {/* Active Portal Badge Display */}
        <div className="flex items-center justify-between text-xs px-1">
          <span className="text-brand-muted">Signing into:</span>
          <span className="font-bold text-brand-text">
            {roleLabels[selectedRole] || 'Portal'}
          </span>
        </div>

        {/* API Error Notification */}
        {apiError && (
          <div
            role="alert"
            className={`p-4 rounded-2xl text-xs space-y-2 animate-in fade-in-50 duration-200 text-left ${
              apiError.type === 'rateLimit'
                ? 'bg-amber-50 border border-amber-200 text-amber-950'
                : apiError.type === 'roleMismatch'
                ? 'bg-purple-50 border border-purple-200 text-purple-950'
                : 'bg-rose-50 border border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {apiError.type === 'rateLimit' ? (
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              ) : apiError.type === 'roleMismatch' ? (
                <Lock className="w-4 h-4 text-purple-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              )}
              <span className={
                apiError.type === 'rateLimit' ? 'text-amber-900' :
                apiError.type === 'roleMismatch' ? 'text-purple-900' : 'text-rose-900'
              }>
                {apiError.title}
              </span>
            </div>
            
            <p className="text-brand-muted leading-relaxed">
              {apiError.message}
            </p>

            {apiError.suggestedRole && (
              <button
                type="button"
                onClick={() => handleRoleTabClick(apiError.suggestedRole)}
                className="mt-1 text-xs font-bold text-purple-800 underline hover:text-purple-950 cursor-pointer"
              >
                Switch to {apiError.suggestedRole.charAt(0).toUpperCase() + apiError.suggestedRole.slice(1)} Portal Now →
              </button>
            )}
          </div>
        )}

        {/* Email Field */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="login-email"
            className="block text-xs font-bold text-brand-text uppercase tracking-wider"
          >
            Email Address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={email}
            disabled={isSubmitting}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="name@university.edu"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            className={`w-full h-12 px-4 text-sm text-brand-text bg-brand-surface rounded-xl border transition-all duration-200 placeholder:text-brand-muted/40 focus:outline-none ${
              errors.email
                ? 'border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                : 'border-brand-border hover:border-brand-outline focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
            }`}
          />
          {errors.email && (
            <p className="text-xs text-brand-strong font-medium flex items-center gap-1.5 pt-0.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        {/* Password Field */}
        <div className="space-y-1.5 text-left">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-brand-text uppercase tracking-wider"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setForgotPasswordNotice((prev) => !prev)}
              className="text-xs font-semibold text-brand-accent hover:underline focus:outline-none cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <PasswordInput
            id="login-password"
            name="password"
            value={password}
            disabled={isSubmitting}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="Enter your account password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            hasError={Boolean(errors.password)}
          />
          {errors.password && (
            <p className="text-xs text-brand-strong font-medium flex items-center gap-1.5 pt-0.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.password}</span>
            </p>
          )}
        </div>

        {/* Forgot Password Inline Notice */}
        {forgotPasswordNotice && (
          <div className="p-3 bg-brand-bg rounded-xl border border-brand-border text-xs text-brand-muted text-left animate-in fade-in-50 duration-200">
            For academic and institutional security, password resets are coordinated with your university portal convener or platform administrator.
          </div>
        )}

        {/* Remember Me */}
        <div className="flex items-center justify-between text-left">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded text-brand-accent border-brand-border focus:ring-[#E64B24] cursor-pointer"
            />
            <span className="text-xs text-brand-muted">Remember session on this device</span>
          </label>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="w-full shadow-lg shadow-[#E64B24]/20"
            icon={ArrowRight}
          >
            {isSubmitting ? 'Verifying Session...' : `Sign in as ${roleLabels[selectedRole]}`}
          </Button>
        </div>

      </form>
    </AuthLayout>
  );
}

export default LoginPage;
