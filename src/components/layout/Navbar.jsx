import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, Layers, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 25);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#hero' },
    { name: 'Event Types', href: '#event-types' },
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Showcase', href: '#showcase' },
  ];

  const handleScrollTo = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      const navOffset = 90;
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
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'py-3 bg-[#FBF8FF]/85 backdrop-blur-xl border-b border-[#E5E6F0]/80 shadow-sm'
          : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Brand Logo with Creative Touch */}
          <a
            href="#hero"
            onClick={(e) => handleScrollTo(e, '#hero')}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0056C4] via-[#4155BA] to-[#8A3B91] p-0.5 shadow-md shadow-[#0056C4]/20 group-hover:scale-105 group-hover:rotate-3 transition-transform duration-300">
              <div className="w-full h-full bg-[#11193C] rounded-[14px] flex items-center justify-center">
                <Layers className="w-5 h-5 text-white transition-transform group-hover:scale-110" />
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-display font-extrabold tracking-tight text-[#11193C] group-hover:text-[#0056C4] transition-colors">
                  EventFlow
                </span>
                <span className="w-2 h-2 rounded-full bg-[#8A3B91] animate-pulse"></span>
              </div>
              <span className="text-[9px] font-semibold tracking-widest text-[#414755] uppercase -mt-1 hidden sm:block">
                Lifecycle Engine
              </span>
            </div>
          </a>

          {/* Center: Capsule Floating Nav Bar */}
          <nav className="hidden md:flex items-center gap-1 bg-white/80 backdrop-blur-md border border-[#E5E6F0] rounded-full px-5 py-2 shadow-xs hover:border-[#CCD0E2] transition-colors">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-4 py-1.5 text-xs font-semibold tracking-wide text-[#414755] hover:text-[#0056C4] hover:bg-[#0056C4]/5 rounded-full transition-all duration-200"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              className="text-xs font-semibold text-[#414755] hover:text-[#11193C] px-4 py-2 rounded-full hover:bg-black/5 transition-colors"
            >
              Sign In
            </button>
            <Button
              href="#cta"
              onClick={(e) => handleScrollTo(e, '#cta')}
              variant="primary"
              size="md"
              icon={ArrowRight}
              className="group shadow-md shadow-[#0056C4]/20"
            >
              Start Journey
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-2xl bg-white/90 border border-[#E5E6F0] text-[#11193C] shadow-xs hover:bg-white focus:outline-none"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E5E6F0] bg-[#FBF8FF]/95 backdrop-blur-2xl px-6 pt-4 pb-8 space-y-4 shadow-2xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-4 py-3 rounded-xl text-lg font-display font-bold text-[#11193C] hover:text-[#0056C4] hover:bg-white transition-all"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E5E6F0] flex flex-col gap-3">
            <button
              type="button"
              className="w-full py-3 text-center text-sm font-semibold text-[#414755] rounded-full bg-white border border-[#E5E6F0]"
            >
              Sign In
            </button>
            <Button
              href="#cta"
              onClick={(e) => handleScrollTo(e, '#cta')}
              variant="primary"
              size="lg"
              className="w-full"
              icon={ArrowRight}
            >
              Start Journey
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
