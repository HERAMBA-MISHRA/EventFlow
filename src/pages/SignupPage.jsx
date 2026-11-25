import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Lock,
  Terminal,
  Info,
  LogOut,
} from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { PasswordRequirements } from '../components/auth/PasswordRequirements';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/auth';
import { getRoleDashboardPath } from '../components/auth/ProtectedRoute';

export function SignupPage() {
  const { user, isAuthenticated, signup, logout } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('organizer'); // 'organizer' | 'participant' | 'admin'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(null);

  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setApiError(null);
    setErrors({});
  };

  const handleSignOutToRegister = async () => {
    try {
      setIsSigningOut(true);
      await logout();
      setSelectedRole('organizer');
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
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
    setSignupSuccess(null);

    // Guard against attempted admin signup from UI
    if (selectedRole === 'admin') {
      setApiError({
        type: 'general',
        title: 'Restricted Provisioning',
        message: 'Administrator accounts cannot be self-registered publicly.',
      });
      return;
    }

    if (!['organizer', 'participant'].includes(selectedRole)) {
      setApiError({
        type: 'general',
        title: 'Invalid Role Selection',
        message: 'Please choose either Organizer or Participant for registration.',
      });
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const newErrors = {};

    // Validate Full Name
    if (!trimmedName) {
      newErrors.fullName = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters.';
    }

    // Validate Email
    if (!trimmedEmail) {
      newErrors.email = 'Email address is required.';
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    // Validate Password (min 12, max 128)
    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 12) {
      newErrors.password = 'Password must be at least 12 characters long.';
    } else if (password.length > 128) {
      newErrors.password = 'Password must not exceed 128 characters.';
    }

    // Validate Confirm Password
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await signup({
        name: trimmedName,
        email: trimmedEmail,
        password,
        confirmPassword,
        role: selectedRole,
      });

      // Clear form inputs on successful registration
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setErrors({});

      setSignupSuccess({
        userName: response.user?.name || response.organizer?.name || trimmedName,
        role: selectedRole,
        message: `Your ${selectedRole} account has been created successfully. Please log in through the ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} portal to access your workspace.`,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 || err.code === 'DUPLICATE_ACCOUNT') {
          setErrors((prev) => ({
            ...prev,
            email: 'An account with this email address already exists. Please sign in instead.',
          }));
        } else if (err.status === 429) {
          setApiError({
            type: 'rateLimit',
            title: 'Too Many Attempts',
            message: 'Too many registration attempts have been made. Please wait 15 minutes before trying again.',
          });
        } else if (err.errors && Array.isArray(err.errors)) {
          const fieldErrors = {};
          for (const errorItem of err.errors) {
            const field = errorItem.field;
            if (field === 'name' || field === 'fullName') fieldErrors.fullName = errorItem.message;
            else if (field === 'email') fieldErrors.email = errorItem.message;
            else if (field === 'password') fieldErrors.password = errorItem.message;
            else if (field === 'confirmPassword') fieldErrors.confirmPassword = errorItem.message;
          }
          setErrors(fieldErrors);
          if (Object.keys(fieldErrors).length === 0) {
            setApiError({
              type: 'validation',
              title: 'Validation Error',
              message: err.message,
            });
          }
        } else {
          setApiError({
            type: 'general',
            title: 'Registration Failed',
            message: err.message || 'Unable to create your account. Please try again.',
          });
        }
      } else {
        setApiError({
          type: 'general',
          title: 'Connection Issue',
          message: 'Unable to connect to the EventFlow server. Please check your network connection.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Active Session Collision Guard
  // Prevents an already-authenticated user from silently mixing accounts
  if (isAuthenticated && user) {
    const currentDashboard = getRoleDashboardPath(user.role);

    return (
      <AuthLayout
        brandingTitle="Active session detected."
        brandingSubtitle="You are currently signed in. To register a different account, please terminate your active session first."
        title="Existing Session Active"
        subtitle={`Signed in as ${user.name} (${user.role})`}
        isSignup={true}
      >
        <div className="p-6 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs text-left space-y-5 animate-in fade-in-50 duration-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#091B39] text-white flex items-center justify-center font-bold text-sm shrink-0">
              {user.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#091B39] truncate">{user.name}</h3>
              <p className="text-xs text-[#414755] font-mono truncate">{user.email}</p>
            </div>
            <Badge variant="primary" size="sm" className="ml-auto capitalize shrink-0">
              {user.role}
            </Badge>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs text-[#414755] leading-relaxed">
            To prevent session collision and ensure security, new accounts cannot be registered while an active session is established in this browser.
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
              onClick={handleSignOutToRegister}
              className="w-full border-[#EBE6E2] text-[#091B39] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              {isSigningOut ? 'Signing out...' : 'Sign Out & Register New Account'}
            </Button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      brandingTitle="Great events begin with a spark."
      brandingSubtitle="Join university conveners, department chairs, and student leads running frictionless hackathons, competitions, and conferences from one organized workspace."
      title="Create your EventFlow account"
      subtitle="Select your account type to set up your tailored workspace."
      isSignup={true}
    >
      {/* Account Type Selector Pills */}
      <div className="mb-6 space-y-2 text-left">
        <label className="block text-xs font-bold text-[#091B39] uppercase tracking-wider">
          Select Account Type
        </label>

        <div className="grid grid-cols-3 gap-2 p-1.5 bg-[#FCFAF8] rounded-2xl border border-[#EBE6E2]">
          <button
            type="button"
            onClick={() => handleRoleChange('organizer')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'organizer'
                ? 'bg-white text-[#E64B24] shadow-xs border border-[#EBE6E2]'
                : 'text-[#414755] hover:text-[#091B39]'
            }`}
          >
            <span>Organizer</span>
            <span className="text-[10px] font-normal text-[#414755] hidden sm:block">
              Host & Judge
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('participant')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'participant'
                ? 'bg-white text-[#091B39] shadow-xs border border-[#EBE6E2]'
                : 'text-[#414755] hover:text-[#091B39]'
            }`}
          >
            <span>Participant</span>
            <span className="text-[10px] font-normal text-[#414755] hidden sm:block">
              Join & Compete
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleChange('admin')}
            className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all text-center flex flex-col items-center gap-1 cursor-pointer ${
              selectedRole === 'admin'
                ? 'bg-white text-rose-700 shadow-xs border border-[#EBE6E2]'
                : 'text-[#414755] hover:text-[#091B39]'
            }`}
          >
            <span>Developer</span>
            <span className="text-[10px] font-normal text-[#414755] hidden sm:block">
              Admin Only
            </span>
          </button>
        </div>
      </div>

      {/* Success Notification Card */}
      {signupSuccess ? (
        <div className="space-y-6 text-left animate-in fade-in-50 duration-300">
          <div className="p-6 bg-emerald-50/80 rounded-2xl border border-emerald-200 text-emerald-950 space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-emerald-900 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Account Created Successfully!</span>
            </div>
            <p className="text-xs text-[#414755] leading-relaxed">
              Welcome, <strong className="text-[#091B39]">{signupSuccess.userName}</strong>. {signupSuccess.message}
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => navigate('/login', { state: { role: signupSuccess.role } })}
            className="w-full shadow-lg shadow-[#E64B24]/20"
            icon={ArrowRight}
          >
            Continue to Sign In
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setSignupSuccess(null)}
              className="text-xs text-[#414755] hover:text-[#091B39] underline cursor-pointer"
            >
              Register another account
            </button>
          </div>
        </div>
      ) : selectedRole === 'admin' ? (
        /* Option A — Developer / Admin Restricted Access View */
        <div className="p-6 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs text-left space-y-5 animate-in fade-in-50 duration-200">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#091B39]">
                Developer / Admin Access Restricted
              </h3>
              <Badge variant="primary" size="sm" className="bg-rose-100 text-rose-800 border-rose-200">
                Restricted
              </Badge>
            </div>

            <p className="text-xs text-[#414755] leading-relaxed">
              Administrator accounts possess platform-wide privileges and require authorized server-side provisioning. Public self-registration is strictly prohibited to preserve multi-tenant security.
            </p>
          </div>

          {/* Secure Provisioning Procedure Box */}
          <div className="p-4 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#091B39]">
              <Terminal className="w-4 h-4 text-[#E64B24]" />
              <span>Authorized Operator CLI Command</span>
            </div>
            <p className="text-[11px] text-[#414755]">
              Run the provisioning script from the server terminal to initialize an administrator:
            </p>
            <div className="p-2.5 rounded-xl bg-[#091B39] text-white font-mono text-[11px] overflow-x-auto select-all">
              node server/scripts/createAdmin.js "Name" "admin@university.edu" "SecurePassword12!"
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => handleRoleChange('organizer')}
              className="w-full sm:w-auto border-[#EBE6E2] text-xs text-[#091B39]"
            >
              Back to Organizer Signup
            </Button>

            <Link
              to="/login"
              state={{ role: 'admin' }}
              className="w-full sm:w-auto"
            >
              <Button
                variant="primary"
                size="md"
                className="w-full text-xs shadow-sm"
                icon={ArrowRight}
              >
                Sign In as Admin
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        /* Option B & C — Organizer & Participant Signup Form */
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          
          {/* Optional Participant Notice */}
          {selectedRole === 'participant' && (
            <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-blue-950 text-left flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <p className="text-xs text-[#414755] leading-relaxed">
                <strong className="text-[#091B39]">Note:</strong> Account creation is optional for participants. You can still register for public university events as a guest.
              </p>
            </div>
          )}

          {/* API Error Notification */}
          {apiError && (
            <div
              role="alert"
              className={`p-4 rounded-2xl text-xs space-y-1.5 animate-in fade-in-50 duration-200 text-left ${
                apiError.type === 'rateLimit'
                  ? 'bg-amber-50 border border-amber-200 text-amber-950'
                  : 'bg-rose-50 border border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {apiError.type === 'rateLimit' ? (
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                )}
                <span className={apiError.type === 'rateLimit' ? 'text-amber-900' : 'text-rose-900'}>
                  {apiError.title}
                </span>
              </div>
              <p className="text-[#414755] leading-relaxed">
                {apiError.message}
              </p>
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="signup-name"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Full Name
            </label>
            <input
              id="signup-name"
              name="name"
              type="text"
              value={fullName}
              disabled={isSubmitting}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                if (apiError) setApiError(null);
              }}
              placeholder={selectedRole === 'organizer' ? 'Dr. Sarah Connor' : 'Alex Mercer'}
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
              className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none ${
                errors.fullName
                  ? 'border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                  : 'border-[#EBE6E2] hover:border-[#DDD7D1] focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
              }`}
            />
            {errors.fullName && (
              <p className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.fullName}</span>
              </p>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="signup-email"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Email Address
            </label>
            <input
              id="signup-email"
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
              className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none ${
                errors.email
                  ? 'border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                  : 'border-[#EBE6E2] hover:border-[#DDD7D1] focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
              }`}
            />
            {errors.email && (
              <p className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="signup-password"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Password
            </label>
            <PasswordInput
              id="signup-password"
              name="password"
              value={password}
              disabled={isSubmitting}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                if (apiError) setApiError(null);
              }}
              placeholder="Minimum 12 characters"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              hasError={Boolean(errors.password)}
            />
            {errors.password && (
              <p className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.password}</span>
              </p>
            )}
            <PasswordRequirements password={password} />
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="signup-confirm-password"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Confirm Password
            </label>
            <PasswordInput
              id="signup-confirm-password"
              name="confirmPassword"
              value={confirmPassword}
              disabled={isSubmitting}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                if (apiError) setApiError(null);
              }}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              hasError={Boolean(errors.confirmPassword)}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.confirmPassword}</span>
              </p>
            )}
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
              {isSubmitting
                ? 'Creating Account...'
                : selectedRole === 'participant'
                ? 'Create Participant Account'
                : 'Create Organizer Account'}
            </Button>
          </div>

        </form>
      )}
    </AuthLayout>
  );
}

export default SignupPage;
