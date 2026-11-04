import React from 'react';
import { Layers, Mail, ArrowUpRight, Globe, Share2, Heart } from 'lucide-react';

export function Footer() {
  const quickLinks = [
    { name: 'Home', href: '#hero' },
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Event Types', href: '#event-types' },
    { name: 'Inside Platform', href: '#about' },
  ];

  const featureLinks = [
    { name: 'Smart Registration Forms', href: '#features' },
    { name: 'Participant Database', href: '#features' },
    { name: 'Automated Email Broadcasts', href: '#features' },
    { name: 'Digital Judge Rubrics', href: '#features' },
    { name: 'Live Consensus Leaderboard', href: '#features' },
    { name: 'Instant Tamper-Proof Certificates', href: '#features' },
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
    <footer className="bg-white border-t border-[#E5E6F0] pt-16 pb-12 text-[#414755]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8 pb-12 border-b border-[#E5E6F0]">
          
          {/* Brand Column (2 cols on lg) */}
          <div className="lg:col-span-2 space-y-4">
            <a
              href="#hero"
              onClick={(e) => handleScrollTo(e, '#hero')}
              className="flex items-center gap-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0056C4] via-[#4155BA] to-[#8A3B91] p-0.5 shadow-sm">
                <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center">
                  <Layers className="w-4 h-4 text-[#0056C4]" />
                </div>
              </div>
              <span className="text-xl font-bold tracking-tight text-[#11193C]">
                EventFlow
              </span>
            </a>

            <p className="text-sm text-[#414755] leading-relaxed max-w-sm font-normal">
              The complete event lifecycle management platform engineered for college conveners, student clubs, and tech societies.
            </p>

            <div className="text-xs font-semibold uppercase tracking-wider text-[#0056C4] pt-1">
              "Plan. Conduct. Evaluate. Certify."
            </div>

            <div className="pt-2 flex items-center gap-3 text-xs text-[#414755]">
              <div className="flex items-center gap-1.5 bg-[#F8F9FD] px-3 py-1.5 rounded-lg border border-[#E5E6F0]">
                <Mail className="w-3.5 h-3.5 text-[#0056C4]" />
                <span>support@eventflow.app</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#11193C]">
              Navigation
            </div>
            <ul className="space-y-2 text-sm">
              {quickLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Features Column */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#11193C]">
              Platform Features
            </div>
            <ul className="space-y-2 text-sm">
              {featureLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors"
                  >
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Event Solutions Column */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#11193C]">
              Event Solutions
            </div>
            <ul className="space-y-2 text-sm">
              {eventTypesLinks.map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    onClick={(e) => handleScrollTo(e, item.href)}
                    className="hover:text-[#0056C4] transition-colors"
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

          <div className="flex items-center gap-6">
            <span className="hover:text-[#0056C4] cursor-pointer">Privacy Policy</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Terms of Service</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Security Standards</span>
            <span className="hover:text-[#0056C4] cursor-pointer">Status</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
