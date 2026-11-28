import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  const dashboardLabel = user?.role === 'admin'
    ? 'Admin Console'
    : user?.role === 'participant'
    ? 'Participant Portal'
    : 'Organizer Dashboard';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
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

    if (location.pathname !== '/') {
      window.location.href = `/${href}`;
      return;
    }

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
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'py-3 bg-brand-bg/90 backdrop-blur-xl border-b border-brand-border/90 shadow-xs'
          : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Brand Logo using Official Transparent Asset */}
          <Link
            to="/"
            onClick={(e) => {
              if (location.pathname === '/') {
                handleScrollTo(e, '#hero');
              }
            }}
            className="flex items-center group focus:outline-none"
            aria-label="EventFlow Home"
          >
            <div className="h-9 sm:h-10 flex items-center transition-transform duration-300 group-hover:scale-[1.03]">
              <img
                src="/brand/eventflow-logo.png"
                alt="EventFlow Logo"
                className="h-full w-auto max-w-[170px] sm:max-w-[195px] object-contain select-none"
              />
            </div>
          </Link>

          {/* Center: Capsule Floating Nav Bar */}
          <nav className="hidden md:flex items-center gap-1 bg-brand-surface/85 backdrop-blur-md border border-brand-border rounded-full px-5 py-2 shadow-xs hover:border-brand-outline transition-colors">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-4 py-1.5 text-xs font-bold tracking-wide text-brand-muted hover:text-brand-accent hover:bg-[#E64B24]/5 rounded-full transition-all duration-200"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right: Actions */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Button
                to="/dashboard"
                variant="primary"
                size="md"
                icon={LayoutDashboard}
                className="group shadow-md shadow-[#E64B24]/20"
              >
                {dashboardLabel}
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-xs font-bold text-brand-muted hover:text-brand-text px-4 py-2 rounded-full hover:bg-black/5 transition-colors"
                >
                  Sign In
                </Link>
                <Button
                  to="/signup"
                  variant="primary"
                  size="md"
                  icon={ArrowRight}
                  className="group shadow-md shadow-[#E64B24]/20"
                >
                  Start Journey
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-2xl bg-brand-surface/90 border border-brand-border text-brand-text shadow-xs hover:bg-brand-surface focus:outline-none cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-brand-border bg-brand-bg/95 backdrop-blur-2xl px-6 pt-4 pb-8 space-y-4 shadow-2xl animate-in slide-in-from-top-4 duration-300">
          <div className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleScrollTo(e, link.href)}
                className="px-4 py-3 rounded-xl text-lg font-display font-bold text-brand-text hover:text-brand-accent hover:bg-brand-surface transition-all"
              >
                {link.name}
              </a>
            ))}
          </div>

          <div className="pt-4 border-t border-brand-border flex flex-col gap-3">
            {isAuthenticated ? (
              <Button
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                variant="primary"
                size="lg"
                className="w-full"
                icon={LayoutDashboard}
              >
                {dashboardLabel}
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 text-center text-sm font-bold text-brand-muted rounded-full bg-brand-surface border border-brand-border block hover:text-brand-text transition-colors"
                >
                  Sign In
                </Link>
                <Button
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  variant="primary"
                  size="lg"
                  className="w-full"
                  icon={ArrowRight}
                >
                  Start Journey
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
