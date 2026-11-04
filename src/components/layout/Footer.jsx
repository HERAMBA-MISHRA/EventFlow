import React from 'react';
import { Mail } from 'lucide-react';

export function Footer() {
  const quickLinks = [
    { name: 'Home', href: '#hero' },
    { name: 'Event Types', href: '#event-types' },
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Showcase', href: '#showcase' },
  ];

  const featureLinks = [
    { name: 'Smart Registration Forms', href: '#features' },
    { name: 'Participant Database', href: '#features' },
    { name: 'Automated Email Broadcasts', href: '#features' },
    { name: 'Digital Judge Rubrics', href: '#features' },
    { name: 'Consensus Leaderboard', href: '#features' },
    { name: 'Tamper-Proof Certificates', href: '#features' },
  ];

  const eventTypesLinks = [
    { name: 'Hackathons & Sprints', href: '#event-types' },
    { name: 'Coding Competitions', href: '#event-types' },
    { name: 'Pitching & Venture Sprints', href: '#event-types' },
    { name: 'Workshops & Seminars', href: '#event-types' },
    { name: 'Campus Ambassador Events', href: '#event-types' },
    { name: 'Annual College Festivals', href: '#event-types' },
  ];

  const handleScrollTo = (e, href) => {
    e.preventDefault();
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
    <footer className="bg-white border-t border-[#EBE6E2] pt-20 pb-12 text-[#414755] relative overflow-hidden">
      
      {/* Massive Subtle Background Brand Watermark */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-[#091B39]/[0.02] tracking-tighter select-none pointer-events-none whitespace-nowrap">
        EVENTFLOW
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Main Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8 pb-16 border-b border-[#EBE6E2]">
          
          {/* Brand Info with Official Logo Asset */}
          <div className="lg:col-span-2 space-y-5">
            <a
              href="#hero"
              onClick={(e) => handleScrollTo(e, '#hero')}
              className="inline-block group focus:outline-none"
              aria-label="EventFlow Home"
            >
              <div className="h-10 sm:h-11 flex items-center transition-transform duration-300 group-hover:scale-[1.02]">
                <img
                  src="/brand/eventflow-logo.png"
                  alt="EventFlow Logo"
                  className="h-full w-auto max-w-[190px] sm:max-w-[210px] object-contain select-none"
                />
              </div>
            </a>

            <p className="text-sm text-[#414755] leading-relaxed max-w-sm font-normal">
              The creative lifecycle management platform engineered for college conveners, student clubs, and tech societies.
            </p>

            <div className="text-xs font-bold uppercase tracking-widest text-[#A30D3B]">
              "Plan. Conduct. Evaluate. Certify."
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2 bg-[#FCFAF8] px-3.5 py-2 rounded-xl border border-[#EBE6E2]">
                <Mail className="w-4 h-4 text-[#E64B24]" />
                <span className="font-semibold text-[#091B39]">support@eventflow.app</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>All Systems Live</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#091B39]">
              Navigation
            </div>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#E64B24] transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Features */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#091B39]">
              Platform Features
            </div>
            <ul className="space-y-2.5 text-sm">
              {featureLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#E64B24] transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Event Solutions */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#091B39]">
              Event Archetypes
            </div>
            <ul className="space-y-2.5 text-sm">
              {eventTypesLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#E64B24] transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom Sub-Footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#414755]">
          <div>
            © {new Date().getFullYear()} EventFlow Technologies. All rights reserved.
          </div>

          <div className="flex items-center gap-6 font-medium">
            <span className="hover:text-[#E64B24] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#E64B24] cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#E64B24] cursor-pointer">Security Standards</span>
            <span className="hover:text-[#E64B24] cursor-pointer">Campus Program</span>
          </div>
        </div>

      </div>
    </footer>
  );
}

export default Footer;
