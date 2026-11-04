import React from 'react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconPosition = 'right',
  onClick,
  href,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none rounded-xl';

  const variants = {
    primary: 'bg-[#0056C4] hover:bg-[#0047a8] text-white shadow-sm hover:shadow-md hover:shadow-[#0056C4]/20 focus:ring-[#0056C4] active:scale-[0.98]',
    secondary: 'bg-white hover:bg-[#F3F4FB] text-[#11193C] border border-[#E5E6F0] hover:border-[#CCD0E2] shadow-sm focus:ring-[#0056C4] active:scale-[0.98]',
    accent: 'bg-[#8A3B91] hover:bg-[#742f7a] text-white shadow-sm hover:shadow-md hover:shadow-[#8A3B91]/20 focus:ring-[#8A3B91] active:scale-[0.98]',
    outline: 'bg-transparent hover:bg-[#0056C4]/5 text-[#0056C4] border border-[#0056C4] focus:ring-[#0056C4]',
    ghost: 'bg-transparent hover:bg-[#11193C]/5 text-[#414755] hover:text-[#11193C] focus:ring-slate-300',
    white: 'bg-white hover:bg-[#FBF8FF] text-[#0056C4] font-semibold shadow-md hover:shadow-lg focus:ring-white active:scale-[0.98]',
    whiteOutline: 'bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-sm focus:ring-white active:scale-[0.98]',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-base px-6 py-3 gap-2.5',
  };

  const combinedStyles = `${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`;

  if (href) {
    return (
      <a href={href} className={combinedStyles} {...props}>
        {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
        <span>{children}</span>
        {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={combinedStyles} {...props}>
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
      <span>{children}</span>
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
    </button>
  );
}
