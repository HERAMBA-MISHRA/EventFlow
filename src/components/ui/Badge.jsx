import React from 'react';

export function Badge({
  children,
  variant = 'blue',
  size = 'md',
  className = '',
  dot = false,
  icon: Icon,
}) {
  const baseStyles = 'inline-flex items-center font-medium rounded-full select-none';

  const variants = {
    blue: 'bg-[#0056C4]/10 text-[#0056C4] border border-[#0056C4]/20',
    purple: 'bg-[#8A3B91]/10 text-[#8A3B91] border border-[#8A3B91]/20',
    secondary: 'bg-[#4155BA]/10 text-[#4155BA] border border-[#4155BA]/20',
    gray: 'bg-[#11193C]/5 text-[#414755] border border-[#E5E6F0]',
    success: 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-700 border border-amber-500/20',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-2',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  const dotColors = {
    blue: 'bg-[#0056C4]',
    purple: 'bg-[#8A3B91]',
    secondary: 'bg-[#4155BA]',
    gray: 'bg-[#414755]',
    success: 'bg-emerald-600',
    amber: 'bg-amber-600',
  };

  return (
    <span className={`${baseStyles} ${variants[variant] || variants.blue} ${sizes[size] || sizes.md} ${className}`}>
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant] || dotColors.blue} animate-pulse`} />
      )}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{children}</span>
    </span>
  );
}

