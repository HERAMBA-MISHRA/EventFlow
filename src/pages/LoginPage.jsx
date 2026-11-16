import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertCircle, Info, Lock } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { Button } from '../components/ui/Button';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [devNotice, setDevNotice] = useState(null);
  const [forgotPasswordNotice, setForgotPasswordNotice] = useState(false);

  // Email format validation helper
  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setDevNotice(null);

    const trimmedEmail = email.trim();
    const newErrors = {};

    // Validate email
    if (!trimmedEmail) {
      newErrors.email = 'Email address is required.';
    } else if (!isValidEmail(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address (e.g., name@university.edu).';
    }

    // Validate password
    if (!password) {
      newErrors.password = 'Password is required.';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    // Simulate clean submission handling without pretending to authenticate
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      // Clear password from memory state after attempt for security preparation
      setDevNotice({
        type: 'info',
        message: 'Authentication will be available once backend integration is complete.',
        details: 'The frontend form validation passed successfully. No credentials have been transmitted or stored.',
      });
    }, 400);
  };

  return (
    <AuthLayout
      brandingTitle="Welcome back to the flow."
      brandingSubtitle="Pick up right where you left off — orchestrate participants, judge rubrics, and automated certificates from one unified command workspace."
      title="Sign in to EventFlow"
      subtitle="Enter your email and password to access your event dashboard."
      isSignup={false}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        
        {/* Development State Notice */}
        {devNotice && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1.5 animate-in fade-in-50 duration-200"
          >
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <Info className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>Development State Notice</span>
            </div>
            <p className="text-[#414755] leading-relaxed">
              {devNotice.message}
            </p>
            {devNotice.details && (
              <p className="text-[11px] text-[#414755]/80 italic">
                {devNotice.details}
              </p>
            )}
          </div>
        )}

        {/* Email Field */}
        <div className="space-y-1.5 text-left">
          <label
            htmlFor="login-email"
            className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
          >
            Email Address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            placeholder="convener@university.edu"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none ${
              errors.email
                ? 'border-[#A30D3B] focus:border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
                : 'border-[#EBE6E2] hover:border-[#DDD7D1] focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
            }`}
          />
          {errors.email && (
            <p
              id="login-email-error"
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
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-[#091B39] uppercase tracking-wider"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setForgotPasswordNotice((prev) => !prev)}
              className="text-xs font-semibold text-[#E64B24] hover:text-[#cf3e1a] hover:underline focus:outline-none focus:ring-1 focus:ring-[#E64B24] rounded cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <PasswordInput
            id="login-password"
            name="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            error={errors.password}
            autoComplete="current-password"
            placeholder="Enter your password"
          />

          {errors.password && (
            <p
              id="login-password-error"
              role="alert"
              className="text-xs text-[#A30D3B] font-medium flex items-center gap-1.5 pt-0.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.password}</span>
            </p>
          )}

          {/* Forgot Password Nonfunctional Placeholder Notice */}
          {forgotPasswordNotice && (
            <div
              role="status"
              className="p-3 bg-[#FCFAF8] rounded-xl border border-[#EBE6E2] text-xs text-[#414755] space-y-1 animate-in fade-in-50 duration-150"
            >
              <div className="font-bold text-[#091B39] flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-[#E64B24]" aria-hidden="true" />
                <span>Password Recovery Notice</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Password recovery functionality is currently in development and will be activated once the authentication backend is integrated.
              </p>
            </div>
          )}
        </div>

        {/* Remember Me Checkbox (Visual control only, not persisted) */}
        <div className="flex items-center text-left">
          <label className="flex items-center gap-2.5 text-xs text-[#414755] cursor-pointer select-none">
            <input
              type="checkbox"
              name="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded text-[#E64B24] border-[#EBE6E2] focus:ring-2 focus:ring-[#E64B24]/20 cursor-pointer accent-[#E64B24]"
            />
            <span className="font-medium text-[#091B39]">Remember this browser</span>
          </label>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting}
          className="w-full shadow-lg shadow-[#E64B24]/20 mt-2"
          icon={ArrowRight}
        >
          {isSubmitting ? 'Validating...' : 'Sign In'}
        </Button>

        {/* Link to Signup */}
        <div className="pt-2 text-center text-xs text-[#414755]">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="font-bold text-[#E64B24] hover:text-[#cf3e1a] hover:underline transition-colors"
          >
            Create an account
          </Link>
        </div>

      </form>
    </AuthLayout>
  );
}

export default LoginPage;
