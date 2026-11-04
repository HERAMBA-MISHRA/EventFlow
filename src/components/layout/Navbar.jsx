import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, Sparkles, CalendarCheck, Layers } from 'lucide-react';
import { Button } from '../ui/Button';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#hero' },
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Event Types', href: '#event-types' },
    { name: 'About', href: '#about' },
  ];

  const handleScrollTo = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      const navOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#FBF8FF]/90 backdrop-blur-md border-b border-[#E5E6F0] shadow-sm'
          : 'bg-[#FBF8FF]/70 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Left: Brand Logo */}
          <a
            href="#hero"
            onClick={(e) => handleScrollTo(e, '#hero')}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#0056C4] via-[#4155BA] to-[#8A3B91] p-0.5 shadow-md shadow-[#0056C4]/20 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center">
                <Layers className="w-5 h-5 text-[#0056C4] transition-colors group-hover:text-[#8A3B91]" />
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-bold tracking-tight text-[#11193C] group-hover:text-[#0056C4] transition-colors">
                  EventFlow
                </span>
                <span className="w-2 h-2 rounded-full bg-[#8A3B91]"></span>
              </div>
              <span className="text-[10px] font-semibold text-[#414755] uppercase tracking-wider -mt-1 hidden sm:block">
                Lifecycle Platform
              </span>
            </div>
          </a>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2 bg-white/70 backdrop-blur-sm border border-[#E5E6F0] rounded-full px-4 py-1.5 shadow-xs">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-3.5 py-1.5 text-sm font-medium text-[#414755] hover:text-[#0056C4] hover:bg-[#0056C4]/5 rounded-full transition-all duration-150"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right: Auth & CTA */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => {}}
              className="text-sm font-medium text-[#414755] hover:text-[#11193C] px-3.5 py-2 rounded-lg hover:bg-[#11193C]/5 transition-colors"
            >
              Sign In
            </button>
            <Button
              href="#cta"
              onClick={(e) => handleScrollTo(e, '#cta')}
              variant="primary"
              size="md"
              icon={ArrowRight}
              iconPosition="right"
            >
              Get Started
            </Button>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-[#414755] hover:text-[#11193C] hover:bg-white border border-[#E5E6F0] focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E5E6F0] bg-[#FBF8FF] px-4 pt-2 pb-6 space-y-3 shadow-lg animate-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-4 py-2.5 rounded-lg text-base font-medium text-[#414755] hover:text-[#0056C4] hover:bg-white transition-colors"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E5E6F0] flex flex-col gap-2.5">
            <button
              type="button"
              className="w-full py-2.5 text-center text-sm font-medium text-[#414755] hover:text-[#11193C] rounded-xl border border-[#E5E6F0] bg-white transition-colors"
            >
              Sign In
            </button>
            <Button
              href="#cta"
              onClick={(e) => handleScrollTo(e, '#cta')}
              variant="primary"
              size="md"
              className="w-full"
              icon={ArrowRight}
            >
              Get Started
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
