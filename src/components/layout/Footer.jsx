import React from 'react';
import { Layers, Mail, ArrowUpRight, Globe, Sparkles } from 'lucide-react';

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
    <footer className="bg-white border-t border-[#E5E6F0] pt-20 pb-12 text-[#414755] relative overflow-hidden">
      
      {/* Massive Subtle Background Brand Watermark (Outcrowd signature agency style) */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[140px] sm:text-[220px] lg:text-[280px] font-display font-black text-[#11193C]/[0.02] tracking-tighter select-none pointer-events-none whitespace-nowrap">
        EVENTFLOW
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Main Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8 pb-16 border-b border-[#E5E6F0]">
          
          {/* Brand Info (2 cols on lg) */}
          <div className="lg:col-span-2 space-y-5">
            <a
              href="#hero"
              onClick={(e) => handleScrollTo(e, '#hero')}
              className="flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0056C4] via-[#4155BA] to-[#8A3B91] p-0.5 shadow-md">
                <div className="w-full h-full bg-[#11193C] rounded-[14px] flex items-center justify-center">
                  <Layers className="w-5 h-5 text-white" />
                </div>
              </div>
              <span className="text-2xl font-display font-extrabold tracking-tight text-[#11193C]">
                EventFlow
              </span>
            </a>

            <p className="text-sm text-[#414755] leading-relaxed max-w-sm font-normal">
              The creative lifecycle management platform engineered for college conveners, student clubs, and tech societies.
            </p>

            <div className="text-xs font-bold uppercase tracking-widest text-[#0056C4]">
              "Plan. Conduct. Evaluate. Certify."
            </div>

            <div className="pt-2 flex items-center gap-3 text-xs">
              <div className="flex items-center gap-2 bg-[#F8F9FD] px-3.5 py-2 rounded-xl border border-[#E5E6F0]">
                <Mail className="w-4 h-4 text-[#0056C4]" />
                <span className="font-semibold text-[#11193C]">support@eventflow.app</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>All Systems Live</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#11193C]">
              Navigation
            </div>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Features */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#11193C]">
              Platform Features
            </div>
            <ul className="space-y-2.5 text-sm">
              {featureLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors font-medium"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Event Solutions */}
          <div className="space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-[#11193C]">
              Event Archetypes
            </div>
            <ul className="space-y-2.5 text-sm">
              {eventTypesLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors font-medium"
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
            <span className="hover:text-[#0056C4] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Security Standards</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Campus Program</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
