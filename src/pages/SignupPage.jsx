import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { PasswordRequirements } from '../components/auth/PasswordRequirements';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/auth';

export function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(null);

  const { signup } = useAuth();
  const navigate = useNavigate();

  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setApiError(null);
    setSignupSuccess(null);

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
      });

      // Clear form inputs on successful registration
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setErrors({});

      setSignupSuccess({
        organizerName: response.organizer?.name || trimmedName,
        message: 'Your organizer account has been created successfully. You can now sign in to begin organizing events.',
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
            message: 'Too many registration attempts have been made from your device. Please wait 15 minutes before trying again.',
          });
        } else if (err.errors && Array.isArray(err.errors)) {
          // Map backend Zod errors back to individual fields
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

  return (
    <AuthLayout
      brandingTitle="Great events begin with a spark."
      brandingSubtitle="Join university conveners, department chairs, and student leads running frictionless hackathons, competitions, and conferences from one organized workspace."
      title="Create your EventFlow account"
      subtitle="Set up your organizer credentials to begin managing events."
      isSignup={true}
    >
      {/* Success Notification Card */}
      {signupSuccess ? (
        <div className="space-y-6 text-left animate-in fade-in-50 duration-300">
          <div className="p-6 bg-emerald-50/80 rounded-2xl border border-emerald-200 text-emerald-950 space-y-3">
            <div className="flex items-center gap-2.5 font-bold text-emerald-900 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Account Created Successfully!</span>
            </div>
            <p className="text-xs text-[#414755] leading-relaxed">
              Welcome, <strong className="text-[#091B39]">{signupSuccess.organizerName}</strong>. {signupSuccess.message}
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => navigate('/login')}
            className="w-full shadow-lg shadow-[#E64B24]/20"
            icon={ArrowRight}
          >
            Continue to Sign In
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setSignupSuccess(null)}
              className="text-xs text-[#414755] hover:text-[#091B39] underline"
            >
              Register another account
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          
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

          {/* Full Name Field */}
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="signup-name"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Full Name
            </label>
            <input
              id="signup-name"
              name="fullName"
              type="text"
              value={fullName}
              disabled={isSubmitting}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) {
                  setErrors((prev) => ({ ...prev, fullName: undefined }));
                }
                if (apiError) setApiError(null);
              }}
              placeholder="Prof. Alex Mercer or Aarav Sharma"
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
              className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.fullName
                  ? 'border-[#A30D3B] focus:border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                  : 'border-[#EBE6E2] hover:border-[#DDD7D1] focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
              }`}
            />
            {errors.fullName && (
              <p
                id="signup-name-error"
                role="alert"
                className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.fullName}</span>
              </p>
            )}
          </div>

          {/* Email Field */}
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
                if (errors.email) {
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }
                if (apiError) setApiError(null);
              }}
              placeholder="convener@university.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'signup-email-error' : undefined}
              className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.email
                  ? 'border-[#A30D3B] focus:border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                  : 'border-[#EBE6E2] hover:border-[#DDD7D1] focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
              }`}
            />
            {errors.email && (
              <p
                id="signup-email-error"
                role="alert"
                className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {/* Password Field */}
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
                if (errors.password) {
                  setErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (apiError) setApiError(null);
              }}
              error={errors.password}
              autoComplete="new-password"
              placeholder="At least 12 characters"
            />
            {errors.password && (
              <p
                id="signup-password-error"
                role="alert"
                className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.password}</span>
              </p>
            )}
          </div>

          {/* Confirm Password Field */}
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
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
                if (apiError) setApiError(null);
              }}
              error={errors.confirmPassword}
              autoComplete="new-password"
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && (
              <p
                id="signup-confirm-password-error"
                role="alert"
                className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errors.confirmPassword}</span>
              </p>
            )}
          </div>

          {/* Password Requirements Guidance Component */}
          <PasswordRequirements
            password={password}
            confirmPassword={confirmPassword}
            showConfirmRule={Boolean(confirmPassword.length > 0)}
          />

          {/* Submit Button */}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="w-full shadow-lg shadow-[#E64B24]/20 mt-3"
            icon={ArrowRight}
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </Button>

          {/* Link to Login */}
          <div className="pt-2 text-center text-xs text-[#414755]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-[#E64B24] hover:text-[#cf3e1a] hover:underline transition-colors"
            >
              Sign in
            </Link>
          </div>

        </form>
      )}
    </AuthLayout>
  );
}

export default SignupPage;
