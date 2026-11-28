import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  ClipboardCheck, 
  Mail, 
  CheckCircle2, 
  Send, 
  Star, 
  QrCode, 
  Users, 
  Award
} from 'lucide-react';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function FeaturesSection() {
  const containerRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.feature-row').forEach((row) => {
        gsap.fromTo(
          row,
          { y: 60, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 80%',
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={containerRef}
      id="features" 
      className="py-24 md:py-36 bg-brand-surface relative border-t border-brand-border overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-24">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#A30D3B]/10 border border-[#A30D3B]/20 text-brand-strong text-xs font-bold uppercase tracking-widest">
            Complete Lifecycle Architecture
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-brand-text tracking-tight leading-[1.05]">
            Everything Flows. <br />
            <span className="text-ribbon-gradient">
              Nothing Gets Lost.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-brand-muted leading-relaxed font-normal">
            Four deeply integrated pillars replace disconnected spreadsheets, messy email chains, and manual certificate design.
          </p>
        </div>

        {/* Feature Chapters: Editorial Alternating Compositions */}
        <div className="space-y-24 md:space-y-36">
          
          {/* CHAPTER 1: REGISTRATION */}
          <div className="feature-row grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Narrative */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-brand-strong uppercase">
                  Pillar 01 / Intake
                </span>
                <Badge variant="orange" size="sm">Smart Forms</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-brand-text tracking-tight leading-tight">
                Frictionless Intake & Verified Rosters
              </h3>

              <p className="text-base text-brand-muted leading-relaxed font-normal">
                Replace brittle Google Forms with intelligent registration flows. Define custom team limits, automate college domain verification, and collect GitHub handles in one clean pipeline.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E64B24]/10 text-brand-accent flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Custom form fields</strong> with track-specific file uploads & dietary requirements.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E64B24]/10 text-brand-accent flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Real-time seat quotas</strong> that smoothly trigger waitlists without double booking.
                  </div>
                </div>
              </div>
            </div>

            {/* Right Overlapping Visual Composition */}
            <div className="lg:col-span-7 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                {/* Background Card */}
                <div className="bg-brand-bg rounded-3xl p-6 sm:p-8 border border-brand-border shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                    <div className="flex items-center gap-2 text-xs font-bold text-brand-text">
                      <ClipboardCheck className="w-4 h-4 text-brand-accent" />
                      <span>Form Builder: Hackathon Participant Application</span>
                    </div>
                    <Badge variant="orange" size="sm" dot>Live Accepting</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-brand-surface p-3 rounded-xl border border-brand-border">
                      <span className="text-[0.625rem] text-brand-muted block">Track Selection</span>
                      <span className="font-bold text-brand-strong">AI & Intelligent Agents</span>
                    </div>
                    <div className="bg-brand-surface p-3 rounded-xl border border-brand-border">
                      <span className="text-[0.625rem] text-brand-muted block">Team Roster</span>
                      <span className="font-bold text-brand-text">4 of 4 Members Joined</span>
                    </div>
                  </div>

                  <div className="bg-brand-surface p-3.5 rounded-2xl border border-brand-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#E64B24]/10 text-brand-accent font-bold text-xs flex items-center justify-center">
                        AM
                      </div>
                      <div>
                        <div className="font-bold text-brand-text">Aarav Mehta (Team Lead)</div>
                        <div className="text-[0.6875rem] text-brand-muted">Stanford University • CS '27</div>
                      </div>
                    </div>
                    <span className="text-[0.625rem] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      Auto-Approved
                    </span>
                  </div>
                </div>

                {/* Overlapping Floating Status Pill */}
                <div className="absolute -bottom-6 -right-4 sm:-right-6 bg-brand-surface rounded-2xl border border-brand-border shadow-xl p-4 flex items-center gap-3 animate-float-slow z-10">
                  <div className="w-10 h-10 rounded-xl bg-[#E64B24]/10 text-brand-accent flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-brand-text">1,248 Verified</div>
                    <div className="text-[0.625rem] text-brand-muted">Zero duplicate emails</div>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* CHAPTER 2: COMMUNICATION */}
          <div className="feature-row grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Visual First on Desktop */}
            <div className="lg:col-span-7 order-2 lg:order-1 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                {/* Email Interface Mockup */}
                <div className="bg-[#091B39] text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Send className="w-4 h-4 text-brand-accent" />
                      <span>Broadcast Engine • Batch #04</span>
                    </div>
                    <span className="text-[0.625rem] font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      99.8% Delivery
                    </span>
                  </div>

                  <div className="bg-black/40 rounded-2xl p-4 border border-white/10 space-y-2">
                    <div className="text-xs text-slate-400">
                      Subject: <span className="text-white font-bold">Your TechFest 2026 QR Check-in & Table ID</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <span className="text-[0.625rem] font-mono bg-[#E64B24]/30 text-orange-300 px-2.5 py-1 rounded-md border border-[#E64B24]/40">
                        &#123;&#123; participant_name &#125;&#125;
                      </span>
                      <span className="text-[0.625rem] font-mono bg-[#A30D3B]/30 text-rose-300 px-2.5 py-1 rounded-md border border-[#A30D3B]/40">
                        &#123;&#123; table_assignment &#125;&#125;
                      </span>
                      <span className="text-[0.625rem] font-mono bg-[#E99B26]/30 text-amber-300 px-2.5 py-1 rounded-md border border-[#E99B26]/40">
                        &#123;&#123; checkin_qr &#125;&#125;
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-300 pt-2 font-medium">
                    <span>Target Segment: <strong>All Accepted Teams (312)</strong></span>
                    <span className="text-[#E99B26] font-bold cursor-pointer">1-Click Dispatch →</span>
                  </div>
                </div>

                {/* Overlapping floating telemetry chip */}
                <div className="absolute -top-6 -left-4 sm:-left-6 bg-brand-surface rounded-2xl border border-brand-border shadow-xl p-3.5 hidden sm:flex items-center gap-3 animate-float-reverse z-10">
                  <div className="w-8 h-8 rounded-lg bg-[#E64B24]/15 text-brand-accent flex items-center justify-center font-bold">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-brand-text">94% Open Rate</div>
                    <div className="text-[0.625rem] text-brand-muted">Within 15 minutes of blast</div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Narrative */}
            <div className="lg:col-span-5 order-1 lg:order-2 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-brand-accent uppercase">
                  Pillar 02 / Outreach
                </span>
                <Badge variant="orange" size="sm">Automated Mail</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-brand-text tracking-tight leading-tight">
                Context-Aware Email & Live Broadcasts
              </h3>

              <p className="text-base text-brand-muted leading-relaxed font-normal">
                Send segmented announcements, dynamic QR passes, and venue shift alerts in seconds without hitting bounce limits or manual mail merge errors.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E64B24]/10 text-brand-accent flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Merge variables</strong> dynamically injecting table IDs and personalized access passes.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E64B24]/10 text-brand-accent flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Pre-scheduled triggers</strong> dispatching countdown briefings as each round begins.
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* CHAPTER 3: EVALUATION */}
          <div className="feature-row grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Narrative */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-brand-strong uppercase">
                  Pillar 03 / Evaluation
                </span>
                <Badge variant="burgundy" size="sm">Digital Rubrics</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-brand-text tracking-tight leading-tight">
                Transparent Digital Judging & Scorecards
              </h3>

              <p className="text-base text-brand-muted leading-relaxed font-normal">
                Give judges responsive scorecards. EventFlow calculates weighted scores and surfaces ties for organizers to resolve before publication.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#A30D3B]/10 text-brand-strong flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Custom evaluation rubrics</strong> with sliders for code quality, innovation & UX.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#A30D3B]/10 text-brand-strong flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Real-time consensus detection</strong> highlighting discrepancy flags between judges.
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual: Live Rubric Component */}
            <div className="lg:col-span-7 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                <div className="bg-brand-bg rounded-3xl p-6 sm:p-8 border border-brand-border shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                    <div>
                      <div className="text-xs font-bold text-brand-text">Live Scorecard: Team ApexAI</div>
                      <div className="text-[0.6875rem] text-brand-muted">Evaluated by Dr. David Vance (Chair)</div>
                    </div>
                    <span className="text-xs font-bold text-brand-accent bg-brand-surface px-3 py-1 rounded-full border border-brand-border">
                      28.5 / 30.0 Pts
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="flex justify-between text-brand-muted mb-1 font-bold">
                        <span>Technical Innovation & Depth (40%)</span>
                        <span className="font-extrabold text-brand-text">9.5</span>
                      </div>
                      <div className="h-2 w-full bg-brand-border rounded-full overflow-hidden">
                        <div className="h-full bg-[#A30D3B] rounded-full" style={{ width: '95%' }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-brand-muted mb-1 font-bold">
                        <span>Product Viability & Architecture (30%)</span>
                        <span className="font-extrabold text-brand-text">9.0</span>
                      </div>
                      <div className="h-2 w-full bg-brand-border rounded-full overflow-hidden">
                        <div className="h-full bg-[#E64B24] rounded-full" style={{ width: '90%' }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-brand-muted mb-1 font-bold">
                        <span>Presentation & Live Demo (30%)</span>
                        <span className="font-extrabold text-brand-text">10.0</span>
                      </div>
                      <div className="h-2 w-full bg-brand-border rounded-full overflow-hidden">
                        <div className="h-full bg-[#E99B26] rounded-full" style={{ width: '100%' }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-brand-surface rounded-xl border border-brand-border flex items-center justify-between text-xs font-semibold">
                    <span className="text-emerald-800">✓ 5 of 5 Judges submitted</span>
                    <span className="font-bold text-brand-text">Podium Rank: #1</span>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* CHAPTER 4: CERTIFICATION */}
          <div className="feature-row grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Visual First on Desktop */}
            <div className="lg:col-span-7 order-2 lg:order-1 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                {/* Beautiful Certificate Mockup Canvas */}
                <div className="bg-gradient-to-br from-white to-[#FCFAF8] rounded-3xl p-7 sm:p-9 border-2 border-[#E64B24]/30 shadow-2xl space-y-4 text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#E99B26]/10 rounded-bl-full pointer-events-none" />
                  
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#E99B26]/15 text-[#E99B26] flex items-center justify-center">
                    <Star className="w-7 h-7 fill-[#E99B26]" />
                  </div>

                  <div className="text-[0.625rem] font-bold tracking-widest text-brand-strong uppercase">
                    Official Certificate of Excellence
                  </div>

                  <h4 className="text-2xl font-display font-extrabold text-brand-text">
                    Devon Vance
                  </h4>

                  <p className="text-xs text-brand-muted max-w-sm mx-auto leading-relaxed font-normal">
                    Recognized as <strong>Grand Champion (1st Place)</strong> at TechFest 2026 for breakthrough AI systems architecture.
                  </p>

                  <div className="pt-4 border-t border-brand-border flex items-center justify-around text-[0.625rem] text-brand-muted font-semibold">
                    <div>
                      <div className="font-bold text-brand-text">Dr. K. Sharma</div>
                      <div>Convener</div>
                    </div>
                    <div className="flex flex-col items-center">
                      <QrCode className="w-5 h-5 text-brand-accent mb-0.5" />
                      <span className="font-mono text-[9px] text-brand-text">ID: EF-2026-9841</span>
                    </div>
                    <div>
                      <div className="font-bold text-brand-text">Prof. D. Vance</div>
                      <div>Jury Chair</div>
                    </div>
                  </div>
                </div>

                {/* Overlapping Batch status chip */}
                <div className="absolute -bottom-6 -right-4 sm:-right-6 bg-brand-surface rounded-2xl border border-brand-border shadow-xl p-3.5 flex items-center gap-3 animate-float-slow z-10">
                  <div className="w-8 h-8 rounded-lg bg-[#E64B24]/15 text-brand-accent flex items-center justify-center font-bold">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-brand-text">1,248 Ready</div>
                    <div className="text-[0.625rem] text-emerald-800 font-bold">1-Click Dispatch Verified</div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Narrative */}
            <div className="lg:col-span-5 order-1 lg:order-2 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-[#E99B26] uppercase">
                  Pillar 04 / Fulfillment
                </span>
                <Badge variant="gold" size="sm">Verification</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-brand-text tracking-tight leading-tight">
                Verifiable Digital Certificates
              </h3>

              <p className="text-base text-brand-muted leading-relaxed font-normal">
                Configure a certificate template, issue winner and participation PDFs, and link each credential to its EventFlow verification record.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E99B26]/15 text-[#E99B26] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Credential-specific QR codes</strong> linking to EventFlow issuance records.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#E99B26]/15 text-[#E99B26] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-brand-muted">
                    <strong className="text-brand-text">Winner distinctions</strong> automatically applying special gold emblems to top rankers.
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}

export default FeaturesSection;
