import React from 'react';
import { Link } from 'react-router-dom';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  iconPosition = 'right',
  onClick,
  href,
  to,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

  const variants = {
    // Primary is Orange (#E64B24) as specified
    primary: 'bg-[#E64B24] hover:bg-[#cf3e1a] text-white shadow-md hover:shadow-xl hover:shadow-[#E64B24]/25 hover:-translate-y-0.5 focus:ring-[#E64B24] active:scale-[0.98]',
    heroPrimary: 'bg-[#E64B24] hover:bg-[#cf3e1a] text-white shadow-xl hover:shadow-2xl hover:shadow-[#E64B24]/30 hover:-translate-y-1 focus:ring-[#E64B24] active:scale-[0.98]',
    
    // Burgundy (#A30D3B) for important brand elements
    burgundy: 'bg-[#A30D3B] hover:bg-[#890930] text-white shadow-md hover:shadow-xl hover:shadow-[#A30D3B]/25 hover:-translate-y-0.5 focus:ring-[#A30D3B] active:scale-[0.98]',
    
    // Golden Accent (#E99B26)
    gold: 'bg-[#E99B26] hover:bg-[#d2881b] text-[#091B39] font-bold shadow-md hover:shadow-xl hover:shadow-[#E99B26]/25 hover:-translate-y-0.5 focus:ring-[#E99B26] active:scale-[0.98]',

    // Deep Navy (#091B39)
    navy: 'bg-[#091B39] hover:bg-[#142a52] text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 focus:ring-[#091B39] active:scale-[0.98]',

    // Secondary & White surfaces
    secondary: 'bg-white hover:bg-[#FAF6F3] text-[#091B39] border border-[#EBE6E2] hover:border-[#DDD7D1] shadow-xs hover:shadow-md hover:-translate-y-0.5 focus:ring-[#E64B24] active:scale-[0.98]',
    heroSecondary: 'bg-white/85 hover:bg-white text-[#091B39] border border-[#EBE6E2] backdrop-blur-md shadow-xs hover:shadow-md hover:-translate-y-0.5 focus:ring-[#E64B24] active:scale-[0.98]',
    
    outline: 'bg-transparent hover:bg-[#E64B24]/5 text-[#E64B24] border border-[#E64B24] hover:-translate-y-0.5 focus:ring-[#E64B24]',
    ghost: 'bg-transparent hover:bg-[#091B39]/5 text-[#414755] hover:text-[#091B39] focus:ring-slate-300',
    white: 'bg-white hover:bg-[#FCFAF8] text-[#E64B24] font-bold shadow-lg hover:shadow-2xl hover:-translate-y-1 focus:ring-white active:scale-[0.98]',
    whiteOutline: 'bg-white/10 hover:bg-white/20 text-white border border-white/30 backdrop-blur-md hover:-translate-y-0.5 focus:ring-white active:scale-[0.98]',
  };

  const sizes = {
    sm: 'text-xs px-3.5 py-1.5 gap-1.5 rounded-full',
    md: 'text-sm px-5 py-2.5 gap-2 rounded-full',
    lg: 'text-base px-7 py-3.5 gap-2.5 rounded-full',
    xl: 'text-base sm:text-lg px-8 py-4 gap-3 rounded-full',
  };

  const combinedStyles = `${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={combinedStyles} {...props}>
        {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />}
        <span>{children}</span>
        {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1" />}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={combinedStyles} {...props}>
        {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />}
        <span>{children}</span>
        {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1" />}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={combinedStyles} {...props}>
      {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />}
      <span>{children}</span>
      {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1" />}
    </button>
  );
}

export default Button;
