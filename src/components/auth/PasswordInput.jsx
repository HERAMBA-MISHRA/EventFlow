import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function PasswordInput({
  id,
  name = 'password',
  value,
  onChange,
  onBlur,
  placeholder = '••••••••••••',
  error,
  hasError = false,
  disabled = false,
  autoComplete = 'current-password',
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const inputId = id || name;
  const errorId = `${inputId}-error`;
  const describedBy = error
    ? `${errorId} ${ariaDescribedBy || ''}`.trim()
    : ariaDescribedBy;

  return (
    <div className="relative w-full">
      <input
        id={inputId}
        name={name}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={hasError || Boolean(error)}
        aria-describedby={describedBy}
        className={`w-full h-12 px-4 pr-12 text-sm text-brand-text bg-brand-surface rounded-xl border transition-all duration-200 placeholder:text-brand-muted/40 focus:outline-none disabled:opacity-50 disabled:bg-brand-bg disabled:cursor-not-allowed ${
          error || hasError
            ? 'border-[#A30D3B] focus:border-[#A30D3B] focus:ring-2 focus:ring-[#A30D3B]/20'
            : 'border-brand-border hover:border-brand-outline focus:border-[#E64B24] focus:ring-2 focus:ring-[#E64B24]/20'
        } ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={toggleVisibility}
        disabled={disabled}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-brand-muted hover:text-brand-text focus:outline-none focus:ring-2 focus:ring-[#E64B24]/30 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4 transition-transform duration-200" aria-hidden="true" />
        ) : (
          <Eye className="w-4 h-4 transition-transform duration-200" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default PasswordInput;
