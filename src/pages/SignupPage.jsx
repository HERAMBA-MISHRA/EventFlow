import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertCircle, Info, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordInput } from '../components/auth/PasswordInput';
import { PasswordRequirements } from '../components/auth/PasswordRequirements';
import { Button } from '../components/ui/Button';

export function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [devNotice, setDevNotice] = useState(null);

  const isValidEmail = (val) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setDevNotice(null);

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

    // Simulate clean submission handling without pretending to create an account
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setDevNotice({
        type: 'info',
        message: 'Account creation will be available once backend integration is complete.',
        details: 'The signup form validation passed successfully. No user records or credentials were created or saved.',
      });
    }, 450);
  };

  return (
    <AuthLayout
      brandingTitle="Great events begin with a spark."
      brandingSubtitle="Join university conveners, department chairs, and student leads running frictionless hackathons, competitions, and conferences from one organized workspace."
      title="Create your EventFlow account"
      subtitle="Set up your organizer credentials to begin managing events."
      isSignup={true}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        
        {/* Development State Notice */}
        {devNotice && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1.5 animate-in fade-in-50 duration-200 text-left"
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
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) {
                setErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            placeholder="Prof. Alex Mercer or Aarav Sharma"
            autoComplete="name"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'signup-name-error' : undefined}
            className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none ${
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
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            placeholder="convener@university.edu"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
            className={`w-full h-12 px-4 text-sm text-[#091B39] bg-white rounded-xl border transition-all duration-200 placeholder:text-[#414755]/40 focus:outline-none ${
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
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: undefined }));
              }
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
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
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
          {isSubmitting ? 'Validating...' : 'Create Account'}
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
    </AuthLayout>
  );
}

export default SignupPage;
