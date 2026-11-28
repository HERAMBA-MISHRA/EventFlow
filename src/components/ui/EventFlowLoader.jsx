import React from 'react';

export function EventFlowLoader({
  variant = 'fullScreen', // 'fullScreen' | 'inline' | 'button'
  text = 'Loading EventFlow...',
  className = '',
}) {
  // 1. Button Variant: Tiny flowing icon for action buttons
  if (variant === 'button') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <img
          src="/brand/eventflow-icon.png"
          alt="Loading"
          className="w-4 h-4 object-contain animate-ribbon-flow"
        />
        {text && <span className="text-xs font-semibold">{text}</span>}
      </span>
    );
  }

  // 2. Inline Variant: Card or container level loading
  if (variant === 'inline') {
    return (
      <div className={`flex flex-col items-center justify-center p-8 space-y-3 ${className}`}>
        <div className="relative w-12 h-12 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#E64B24]/15 rounded-full blur-md animate-pulse-soft" />
          <img
            src="/brand/eventflow-icon.png"
            alt="EventFlow Ribbon"
            className="w-10 h-10 object-contain relative z-10 animate-ribbon-flow"
          />
        </div>
        {text && (
          <p className="text-xs font-semibold tracking-wider uppercase text-brand-muted">
            {text}
          </p>
        )}
      </div>
    );
  }

  // 3. Full-Screen Variant: Initial loading or page transition
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-brand-bg/95 backdrop-blur-md transition-opacity duration-500 ${className}`}
      role="status"
      aria-label="Loading EventFlow"
    >
      {/* Background ambient ribbon warmth */}
      <div className="absolute w-72 h-72 bg-gradient-to-tr from-[#A30D3B]/10 via-[#E64B24]/10 to-[#E99B26]/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Flowing Brand Icon */}
      <div className="relative z-10 flex flex-col items-center space-y-5">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-tr from-[#A30D3B]/20 to-[#E64B24]/20 rounded-3xl blur-xl animate-pulse-soft" />
          <img
            src="/brand/eventflow-icon.png"
            alt="EventFlow Logo Icon"
            className="w-16 h-16 object-contain relative z-10 animate-ribbon-flow"
          />
        </div>

        {/* Wordmark & Tagline */}
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-1.5">
            <span className="font-display font-black text-2xl tracking-tight text-brand-text">
              EVENT
            </span>
            <span className="font-display font-normal text-2xl tracking-wide text-brand-accent">
              FLOW
            </span>
          </div>
          <p className="text-[0.6875rem] font-bold tracking-widest uppercase text-brand-muted">
            Plan • Conduct • Evaluate • Certify
          </p>
        </div>

        {/* Sleek Minimalist Progress Bar */}
        <div className="w-44 h-1 bg-brand-border rounded-full overflow-hidden mt-2">
          <div className="h-full bg-gradient-to-r from-[#A30D3B] via-[#E64B24] to-[#E99B26] rounded-full animate-pulse w-full" />
        </div>
      </div>
    </div>
  );
}

export default EventFlowLoader;
