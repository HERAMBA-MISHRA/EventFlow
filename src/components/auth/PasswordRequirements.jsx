import React from 'react';
import { Check, Circle } from 'lucide-react';

export function PasswordRequirements({
  password = '',
  confirmPassword = '',
  showConfirmRule = false,
}) {
  const isLengthValid = password.length >= 12 && password.length <= 128;
  const isMatchValid = Boolean(confirmPassword) && password === confirmPassword;

  const requirements = [
    {
      id: 'length',
      label: 'Minimum 12 characters (up to 128)',
      valid: isLengthValid,
    },
    {
      id: 'passphrase',
      label: 'Passphrases and spaces are welcome',
      valid: password.length >= 12,
      isHint: true,
    },
  ];

  if (showConfirmRule) {
    requirements.push({
      id: 'match',
      label: 'Passwords match',
      valid: isMatchValid,
    });
  }

  return (
    <div
      className="p-3.5 bg-brand-bg rounded-xl border border-brand-border space-y-2 text-xs"
      aria-live="polite"
    >
      <div className="font-semibold text-brand-text text-[0.6875rem] uppercase tracking-wider">
        Password Guidelines
      </div>
      <ul className="space-y-1.5" role="list">
        {requirements.map((req) => {
          const isValid = req.valid;
          return (
            <li
              key={req.id}
              className={`flex items-center gap-2 transition-colors duration-200 ${
                isValid
                  ? 'text-emerald-700 font-medium'
                  : 'text-brand-muted'
              }`}
            >
              {isValid ? (
                <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-emerald-700" strokeWidth={3} aria-hidden="true" />
                </div>
              ) : (
                <div className="w-4 h-4 rounded-full bg-brand-border flex items-center justify-center shrink-0">
                  <Circle className="w-2 h-2 text-brand-muted/50 fill-current" aria-hidden="true" />
                </div>
              )}
              <span>{req.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default PasswordRequirements;
