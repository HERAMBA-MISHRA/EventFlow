import React from 'react';

export function Badge({
  children,
  variant = 'orange',
  size = 'md',
  className = '',
  dot = false,
  icon: Icon,
}) {
  const baseStyles = 'inline-flex items-center font-bold rounded-full select-none';

  const variants = {
    orange: 'bg-[#E64B24]/10 text-brand-accent border border-[#E64B24]/25',
    burgundy: 'bg-[#A30D3B]/10 text-brand-strong border border-[#A30D3B]/25',
    gold: 'bg-[#E99B26]/15 text-[#B8710B] border border-[#E99B26]/30',
    navy: 'bg-[#091B39]/10 text-brand-text border border-[#091B39]/20',
    rust: 'bg-[#C33E25]/10 text-[#C33E25] border border-[#C33E25]/25',
    gray: 'bg-[#091B39]/5 text-brand-muted border border-brand-border',
    success: 'bg-emerald-500/10 text-emerald-800 border border-emerald-500/20',
    // Fallback aliases for previous tokens
    blue: 'bg-[#A30D3B]/10 text-brand-strong border border-[#A30D3B]/25',
    purple: 'bg-[#E64B24]/10 text-brand-accent border border-[#E64B24]/25',
    secondary: 'bg-[#E99B26]/15 text-[#B8710B] border border-[#E99B26]/30',
  };

  const sizes = {
    sm: 'text-[0.625rem] px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  const dotColors = {
    orange: 'bg-[#E64B24]',
    burgundy: 'bg-[#A30D3B]',
    gold: 'bg-[#E99B26]',
    navy: 'bg-[#091B39]',
    rust: 'bg-[#C33E25]',
    gray: 'bg-[#414755]',
    success: 'bg-emerald-600',
    blue: 'bg-[#A30D3B]',
    purple: 'bg-[#E64B24]',
    secondary: 'bg-[#E99B26]',
  };

  return (
    <span className={`${baseStyles} ${variants[variant] || variants.orange} ${sizes[size] || sizes.md} ${className}`}>
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant] || dotColors.orange} animate-pulse`} />
      )}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{children}</span>
    </span>
  );
}

export default Badge;
