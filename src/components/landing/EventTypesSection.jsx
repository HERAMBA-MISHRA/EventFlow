import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Laptop, 
  Code2, 
  Presentation, 
  GraduationCap, 
  Sparkles, 
  GitBranch
} from 'lucide-react';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function EventTypesSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.event-bento-card',
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 75%',
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={sectionRef}
      id="event-types" 
      className="py-24 md:py-36 bg-brand-bg relative border-t border-brand-border overflow-hidden"
    >
      {/* Background subtle grid & gradient glow */}
      <div className="absolute inset-0 bg-grid-subtle opacity-50 pointer-events-none" />
      <div className="absolute top-1/3 right-0 w-96 h-96 bg-[#E64B24]/8 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-4xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#E64B24]/10 border border-[#E64B24]/20 text-brand-accent text-xs font-bold uppercase tracking-widest">
            Tailored Archetypes
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-brand-text tracking-tight leading-[1.05]">
            Every Event Has a Story.
          </h2>
          <p className="text-base sm:text-xl text-brand-muted leading-relaxed max-w-2xl mx-auto font-normal">
            Whether you are hosting a 36-hour sprint or an international academic symposium, EventFlow provides the exact lifecycle tooling your format requires.
          </p>
        </div>

        {/* Asymmetrical Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
          
          {/* Card 1: HACKATHONS (8 cols on md/lg) */}
          <div className="event-bento-card md:col-span-8 bg-brand-surface rounded-3xl p-8 lg:p-10 border border-brand-border shadow-sm hover:shadow-2xl hover:border-[#E64B24]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#E64B24]/10 border border-[#E64B24]/20 flex items-center justify-center">
                    <Laptop className="w-6 h-6 text-brand-accent" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-display font-bold text-brand-text group-hover:text-brand-accent transition-colors">
                      Hackathons
                    </h3>
                    <p className="text-xs text-brand-muted">Multi-track engineering & design sprints</p>
                  </div>
                </div>
                <Badge variant="orange" size="sm">Flagship Format</Badge>
              </div>

              <p className="text-sm sm:text-base text-brand-muted leading-relaxed max-w-xl mb-6 font-normal">
                Orchestrate team formation, mentor dispatch queues, milestone GitHub pull requests, and multi-round elimination rounds without switching between Discord, Slack, and Google Sheets.
              </p>

              {/* Bespoke Interactive UI Component for Hackathons */}
              <div className="bg-brand-bg rounded-2xl p-4 border border-brand-border space-y-3">
                <div className="flex items-center justify-between text-xs font-bold pb-2 border-b border-brand-border">
                  <span className="text-brand-text flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-brand-accent" /> Milestone 2: MVP Code Submission
                  </span>
                  <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[0.625rem] font-bold">
                    284 Repos Linked
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
                    <span className="text-[0.625rem] text-brand-muted block">Track 01</span>
                    <span className="font-bold text-brand-text">AI Systems</span>
                  </div>
                  <div className="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
                    <span className="text-[0.625rem] text-brand-muted block">Track 02</span>
                    <span className="font-bold text-brand-text">Web3 & Infra</span>
                  </div>
                  <div className="bg-brand-surface p-2.5 rounded-xl border border-brand-border">
                    <span className="text-[0.625rem] text-brand-muted block">Track 03</span>
                    <span className="font-bold text-brand-text">CleanTech</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom tags */}
            <div className="pt-6 border-t border-brand-border flex flex-wrap gap-2 text-xs text-brand-muted font-semibold relative z-10">
              <span className="bg-brand-bg px-3 py-1 rounded-full border border-brand-border">✓ Team Builder</span>
              <span className="bg-brand-bg px-3 py-1 rounded-full border border-brand-border">✓ Mentor Dispatch</span>
              <span className="bg-brand-bg px-3 py-1 rounded-full border border-brand-border">✓ Table Maps</span>
            </div>

            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#E64B24]/5 to-transparent rounded-bl-full pointer-events-none" />
          </div>

          {/* Card 2: CODING COMPETITIONS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-[#091B39] text-white rounded-3xl p-8 border border-white/10 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Code2 className="w-6 h-6 text-[#E99B26]" />
                </div>
                <span className="text-[0.625rem] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-[#E64B24]/30 text-white border border-[#E64B24]/40">
                  Speed Run
                </span>
              </div>

              <h3 className="text-2xl font-display font-bold text-white mb-2 group-hover:text-[#E99B26] transition-colors">
                Coding Competitions
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-6 font-normal">
                Run coding competitions with registration, judge scorecards, and published rankings.
              </p>

              {/* Code/Leaderboard Snippet */}
              <div className="bg-black/40 rounded-2xl p-3.5 border border-white/10 space-y-2 font-mono text-[0.6875rem]">
                <div className="flex justify-between text-slate-400 text-[0.625rem]">
                  <span>#1 Team ByteForce</span>
                  <span className="text-emerald-400 font-bold">5/5 Solved (00:42:19)</span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full w-[95%]" />
                </div>
                <div className="flex justify-between text-slate-400 text-[0.625rem]">
                  <span>#2 AlgoKings</span>
                  <span className="text-[#E99B26] font-bold">4/5 Solved (+10m pen)</span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-slate-300 font-medium">
              ⚡ Organizer-resolved score ties
            </div>
          </div>

          {/* Card 3: PITCHING COMPETITIONS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-brand-surface rounded-3xl p-8 border border-brand-border shadow-sm hover:shadow-xl hover:border-[#A30D3B]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#A30D3B]/10 border border-[#A30D3B]/20 flex items-center justify-center">
                  <Presentation className="w-6 h-6 text-brand-strong" />
                </div>
                <Badge variant="burgundy" size="sm">VC & Jury</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-brand-text mb-2 group-hover:text-brand-strong transition-colors">
                Pitching Competitions
              </h3>
              <p className="text-sm text-brand-muted leading-relaxed mb-6 font-normal">
                Startup pitch evaluation with weighted criteria, investor scorecards, and private jury feedback.
              </p>

              {/* Pitch Dial Representation */}
              <div className="bg-brand-bg p-3 rounded-2xl border border-brand-border space-y-2 text-xs">
                <div className="flex justify-between text-[0.6875rem]">
                  <span className="text-brand-muted">Market Viability (35%)</span>
                  <span className="font-bold text-brand-strong">9.4 / 10</span>
                </div>
                <div className="flex justify-between text-[0.6875rem]">
                  <span className="text-brand-muted">Tech Defensibility (35%)</span>
                  <span className="font-bold text-brand-accent">9.2 / 10</span>
                </div>
                <div className="flex justify-between text-[0.6875rem]">
                  <span className="text-brand-muted">Pitch Delivery (30%)</span>
                  <span className="font-bold text-[#E99B26]">9.8 / 10</span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-brand-border text-xs text-brand-muted font-semibold">
              ✓ Private juror feedback channels
            </div>
          </div>

          {/* Card 4: WORKSHOPS & SESSIONS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-brand-surface rounded-3xl p-8 border border-brand-border shadow-sm hover:shadow-xl hover:border-[#E64B24]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#E64B24]/10 border border-[#E64B24]/20 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-brand-accent" />
                </div>
                <Badge variant="orange" size="sm">Capacity Cap</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-brand-text mb-2 group-hover:text-brand-accent transition-colors">
                Workshops & Sessions
              </h3>
              <p className="text-sm text-brand-muted leading-relaxed mb-6 font-normal">
                Hands-on masterclasses with hard seat limits, automated waitlists, and pre-session resource drops.
              </p>

              {/* Capacity meter preview */}
              <div className="bg-brand-bg p-3 rounded-2xl border border-brand-border space-y-2 text-xs">
                <div className="flex justify-between font-bold text-brand-text">
                  <span>Lab 402 Workstation</span>
                  <span className="text-brand-accent">60 / 60 Full</span>
                </div>
                <div className="w-full bg-brand-border h-2 rounded-full overflow-hidden">
                  <div className="bg-[#E64B24] h-full w-full" />
                </div>
                <div className="text-[0.625rem] text-brand-strong font-bold">
                  +14 on automated waitlist
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-brand-border text-xs text-brand-muted font-semibold">
              ✓ Single-scan QR attendance pass
            </div>
          </div>

          {/* Card 5: AMBASSADOR & FESTIVALS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-brand-surface rounded-3xl p-8 border border-brand-border shadow-sm hover:shadow-xl hover:border-[#E99B26]/40 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#E99B26]/15 border border-[#E99B26]/30 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-[#E99B26]" />
                </div>
                <Badge variant="gold" size="sm">Outreach OS</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-brand-text mb-2 group-hover:text-[#E99B26] transition-colors">
                Campus Ambassador & Fests
              </h3>
              <p className="text-sm text-brand-muted leading-relaxed mb-6 font-normal">
                Track student referral ladders, university ambassador points, and department symposium schedules.
              </p>

              {/* Referral ranking snippet */}
              <div className="bg-brand-bg p-3 rounded-2xl border border-brand-border space-y-1.5 text-xs">
                <div className="flex justify-between text-[0.6875rem] font-bold text-brand-text">
                  <span>Stanford Lead: Priya S.</span>
                  <span className="text-emerald-800 font-bold">142 Referrals</span>
                </div>
                <div className="flex justify-between text-[0.6875rem] font-bold text-brand-text">
                  <span>Berkeley Lead: Jason K.</span>
                  <span className="text-emerald-800 font-bold">118 Referrals</span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-brand-border text-xs text-brand-muted font-semibold">
              ✓ Cross-campus viral loop incentives
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}

export default EventTypesSection;
