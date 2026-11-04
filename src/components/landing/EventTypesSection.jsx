import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Laptop, 
  Code2, 
  Presentation, 
  GraduationCap, 
  Users2, 
  Sparkles, 
  ArrowUpRight, 
  CheckCircle2, 
  Clock, 
  GitBranch, 
  Sliders, 
  Trophy,
  Zap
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
      className="py-24 md:py-36 bg-[#FBF8FF] relative border-t border-[#E5E6F0] overflow-hidden"
    >
      {/* Background subtle grid & gradient glow */}
      <div className="absolute inset-0 bg-grid-subtle opacity-50 pointer-events-none" />
      <div className="absolute top-1/3 right-0 w-96 h-96 bg-[#8A3B91]/8 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header: Oversized Editorial Agency Style */}
        <div className="max-w-4xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#0056C4]/10 border border-[#0056C4]/20 text-[#0056C4] text-xs font-bold uppercase tracking-widest">
            Tailored Archetypes
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-[#11193C] tracking-tight leading-[1.05]">
            Every Event Has a Story.
          </h2>
          <p className="text-base sm:text-xl text-[#414755] leading-relaxed max-w-2xl mx-auto font-normal">
            Whether you are hosting a 36-hour sprint or an international academic symposium, EventFlow provides the exact lifecycle tooling your format requires.
          </p>
        </div>

        {/* Asymmetrical Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
          
          {/* Card 1: HACKATHONS (Wide Feature: 8 cols on md/lg) */}
          <div className="event-bento-card md:col-span-8 bg-white rounded-3xl p-8 lg:p-10 border border-[#E5E6F0] shadow-sm hover:shadow-2xl hover:border-[#0056C4]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#0056C4]/10 border border-[#0056C4]/20 flex items-center justify-center">
                    <Laptop className="w-6 h-6 text-[#0056C4]" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-display font-bold text-[#11193C] group-hover:text-[#0056C4] transition-colors">
                      Hackathons
                    </h3>
                    <p className="text-xs text-[#414755]">Multi-track engineering & design sprints</p>
                  </div>
                </div>
                <Badge variant="blue" size="sm">Flagship Format</Badge>
              </div>

              <p className="text-sm sm:text-base text-[#414755] leading-relaxed max-w-xl mb-6">
                Orchestrate team formation, mentor dispatch queues, milestone GitHub pull requests, and multi-round elimination rounds without switching between Discord, Slack, and Google Sheets.
              </p>

              {/* Bespoke Interactive UI Component for Hackathons */}
              <div className="bg-[#F8F9FD] rounded-2xl p-4 border border-[#E5E6F0] space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold pb-2 border-b border-[#E5E6F0]">
                  <span className="text-[#11193C] flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5 text-[#0056C4]" /> Milestone 2: MVP Code Submission
                  </span>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                    284 Repos Linked
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-xl border border-[#E5E6F0]">
                    <span className="text-[10px] text-[#414755] block">Track 01</span>
                    <span className="font-bold text-[#11193C]">AI Systems</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-[#E5E6F0]">
                    <span className="text-[10px] text-[#414755] block">Track 02</span>
                    <span className="font-bold text-[#11193C]">Web3 & Infra</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-[#E5E6F0]">
                    <span className="text-[10px] text-[#414755] block">Track 03</span>
                    <span className="font-bold text-[#11193C]">CleanTech</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom tags */}
            <div className="pt-6 border-t border-[#E5E6F0]/80 flex flex-wrap gap-2 text-xs text-[#414755] relative z-10">
              <span className="bg-[#F8F9FD] px-3 py-1 rounded-full border border-[#E5E6F0]">✓ Team Builder</span>
              <span className="bg-[#F8F9FD] px-3 py-1 rounded-full border border-[#E5E6F0]">✓ Mentor Dispatch</span>
              <span className="bg-[#F8F9FD] px-3 py-1 rounded-full border border-[#E5E6F0]">✓ Table Maps</span>
            </div>

            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#0056C4]/5 to-transparent rounded-bl-full pointer-events-none" />
          </div>

          {/* Card 2: CODING COMPETITIONS (Tall Distinctive: 4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-[#11193C] text-white rounded-3xl p-8 border border-[#4155BA]/40 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Code2 className="w-6 h-6 text-[#8A3B91]" />
                </div>
                <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-[#8A3B91]/30 text-white border border-[#8A3B91]/40">
                  Speed Run
                </span>
              </div>

              <h3 className="text-2xl font-display font-bold text-white mb-2 group-hover:text-cyan-300 transition-colors">
                Coding Competitions
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Algorithmic battles with live automated scoring, time penalty multipliers, and instant disqualification gates.
              </p>

              {/* Code/Leaderboard Snippet */}
              <div className="bg-black/40 rounded-2xl p-3.5 border border-white/10 space-y-2 font-mono text-[11px]">
                <div className="flex justify-between text-slate-400 text-[10px]">
                  <span>#1 Team ByteForce</span>
                  <span className="text-emerald-400 font-bold">5/5 Solved (00:42:19)</span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-emerald-400 h-full w-[95%]" />
                </div>
                <div className="flex justify-between text-slate-400 text-[10px]">
                  <span>#2 AlgoKings</span>
                  <span className="text-cyan-400 font-bold">4/5 Solved (+10m pen)</span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-slate-300">
              ⚡ Automated test harness tie-breaking
            </div>
          </div>

          {/* Card 3: PITCHING COMPETITIONS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-white rounded-3xl p-8 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:border-[#8A3B91]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#8A3B91]/10 border border-[#8A3B91]/20 flex items-center justify-center">
                  <Presentation className="w-6 h-6 text-[#8A3B91]" />
                </div>
                <Badge variant="purple" size="sm">VC & Jury</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-[#11193C] mb-2 group-hover:text-[#8A3B91] transition-colors">
                Pitching Competitions
              </h3>
              <p className="text-sm text-[#414755] leading-relaxed mb-6">
                Startup pitch evaluation with weighted criteria, investor scorecards, and private jury feedback.
              </p>

              {/* Pitch Dial Representation */}
              <div className="bg-[#FBF8FF] p-3 rounded-2xl border border-[#E5E6F0] space-y-2 text-xs">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#414755]">Market Viability (35%)</span>
                  <span className="font-bold text-[#8A3B91]">9.4 / 10</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#414755]">Tech Defensibility (35%)</span>
                  <span className="font-bold text-[#0056C4]">9.2 / 10</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#414755]">Pitch Delivery (30%)</span>
                  <span className="font-bold text-emerald-700">9.8 / 10</span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5E6F0] text-xs text-[#414755]">
              ✓ Private juror feedback channels
            </div>
          </div>

          {/* Card 4: WORKSHOPS & SESSIONS (4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-white rounded-3xl p-8 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:border-[#0056C4]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#0056C4]/10 border border-[#0056C4]/20 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6 text-[#0056C4]" />
                </div>
                <Badge variant="blue" size="sm">Capacity Cap</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-[#11193C] mb-2 group-hover:text-[#0056C4] transition-colors">
                Workshops & Sessions
              </h3>
              <p className="text-sm text-[#414755] leading-relaxed mb-6">
                Hands-on masterclasses with hard seat limits, automated waitlists, and pre-session resource drops.
              </p>

              {/* Capacity meter preview */}
              <div className="bg-[#F8F9FD] p-3 rounded-2xl border border-[#E5E6F0] space-y-2 text-xs">
                <div className="flex justify-between font-bold text-[#11193C]">
                  <span>Lab 402 Workstation</span>
                  <span className="text-[#0056C4]">60 / 60 Full</span>
                </div>
                <div className="w-full bg-[#E5E6F0] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#0056C4] h-full w-full" />
                </div>
                <div className="text-[10px] text-amber-700 font-semibold">
                  +14 on automated waitlist
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5E6F0] text-xs text-[#414755]">
              ✓ Single-scan QR attendance pass
            </div>
          </div>

          {/* Card 5: AMBASSADOR & FESTIVALS (Wide Feature: 4 cols on md/lg) */}
          <div className="event-bento-card md:col-span-4 bg-white rounded-3xl p-8 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:border-[#4155BA]/30 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-[#4155BA]/10 border border-[#4155BA]/20 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-[#4155BA]" />
                </div>
                <Badge variant="secondary" size="sm">Outreach OS</Badge>
              </div>

              <h3 className="text-xl font-display font-bold text-[#11193C] mb-2 group-hover:text-[#4155BA] transition-colors">
                Campus Ambassador & Fests
              </h3>
              <p className="text-sm text-[#414755] leading-relaxed mb-6">
                Track student referral ladders, university ambassador points, and department symposium schedules.
              </p>

              {/* Referral ranking snippet */}
              <div className="bg-[#F8F9FD] p-3 rounded-2xl border border-[#E5E6F0] space-y-1.5 text-xs">
                <div className="flex justify-between text-[11px] font-semibold text-[#11193C]">
                  <span>Stanford Lead: Priya S.</span>
                  <span className="text-emerald-700 font-bold">142 Referrals</span>
                </div>
                <div className="flex justify-between text-[11px] font-semibold text-[#11193C]">
                  <span>Berkeley Lead: Jason K.</span>
                  <span className="text-emerald-700 font-bold">118 Referrals</span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E5E6F0] text-xs text-[#414755]">
              ✓ Cross-campus viral loop incentives
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
