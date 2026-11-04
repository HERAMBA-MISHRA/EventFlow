import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  ClipboardCheck, 
  Mail, 
  Scale, 
  Award, 
  CheckCircle2, 
  Send, 
  Sliders, 
  Star, 
  QrCode, 
  Layers, 
  Users, 
  FileCheck2,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function FeaturesSection() {
  const containerRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.feature-row').forEach((row, i) => {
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
      className="py-24 md:py-36 bg-white relative border-t border-[#E5E6F0] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-24">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#4155BA]/10 border border-[#4155BA]/20 text-[#4155BA] text-xs font-bold uppercase tracking-widest">
            Complete Lifecycle Architecture
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-[#11193C] tracking-tight leading-[1.05]">
            Everything Flows. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0056C4] via-[#4155BA] to-[#8A3B91]">
              Nothing Gets Lost.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed font-normal">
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
                <span className="text-xs font-mono font-bold tracking-widest text-[#0056C4] uppercase">
                  Pillar 01 / Intake
                </span>
                <Badge variant="blue" size="sm">Smart Forms</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-[#11193C] tracking-tight leading-tight">
                Frictionless Intake & Verified Rosters
              </h3>

              <p className="text-base text-[#414755] leading-relaxed">
                Replace brittle Google Forms with intelligent registration flows. Define custom team limits, automate college domain verification, and collect GitHub handles in one clean pipeline.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#0056C4]/10 text-[#0056C4] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Custom form fields</strong> with track-specific file uploads & dietary requirements.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#0056C4]/10 text-[#0056C4] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Real-time seat quotas</strong> that smoothly trigger waitlists without double booking.
                  </div>
                </div>
              </div>
            </div>

            {/* Right Overlapping Visual Composition */}
            <div className="lg:col-span-7 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                {/* Background Card */}
                <div className="bg-[#F8F9FD] rounded-3xl p-6 sm:p-8 border border-[#E5E6F0] shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E5E6F0]">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#11193C]">
                      <ClipboardCheck className="w-4 h-4 text-[#0056C4]" />
                      <span>Form Builder: Hackathon Participant Application</span>
                    </div>
                    <Badge variant="success" size="sm" dot>Live Accepting</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-[#E5E6F0]">
                      <span className="text-[10px] text-[#414755] block">Track Selection</span>
                      <span className="font-bold text-[#0056C4]">AI & Intelligent Agents</span>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-[#E5E6F0]">
                      <span className="text-[10px] text-[#414755] block">Team Roster</span>
                      <span className="font-bold text-[#11193C]">4 of 4 Members Joined</span>
                    </div>
                  </div>

                  <div className="bg-white p-3.5 rounded-2xl border border-[#E5E6F0] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#0056C4]/10 text-[#0056C4] font-bold text-xs flex items-center justify-center">
                        AM
                      </div>
                      <div>
                        <div className="font-bold text-[#11193C]">Aarav Mehta (Team Lead)</div>
                        <div className="text-[11px] text-[#414755]">Stanford University • CS '27</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      Auto-Approved
                    </span>
                  </div>
                </div>

                {/* Overlapping Floating Status Pill (Outcrowd style) */}
                <div className="absolute -bottom-6 -right-4 sm:-right-6 bg-white rounded-2xl border border-[#E5E6F0] shadow-xl p-4 flex items-center gap-3 animate-float-slow z-10">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#11193C]">1,248 Verified</div>
                    <div className="text-[10px] text-[#414755]">Zero duplicate emails</div>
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
                <div className="bg-[#11193C] text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                      <Send className="w-4 h-4 text-[#8A3B91]" />
                      <span>Broadcast Engine • Batch #04</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                      99.8% Delivery
                    </span>
                  </div>

                  <div className="bg-black/40 rounded-2xl p-4 border border-white/10 space-y-2">
                    <div className="text-xs text-slate-400">
                      Subject: <span className="text-white font-bold">Your TechFest 2026 QR Check-in & Table ID</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <span className="text-[10px] font-mono bg-[#0056C4]/30 text-cyan-300 px-2.5 py-1 rounded-md border border-cyan-400/30">
                        &#123;&#123; participant_name &#125;&#125;
                      </span>
                      <span className="text-[10px] font-mono bg-[#8A3B91]/30 text-purple-300 px-2.5 py-1 rounded-md border border-purple-400/30">
                        &#123;&#123; table_assignment &#125;&#125;
                      </span>
                      <span className="text-[10px] font-mono bg-white/10 text-slate-300 px-2.5 py-1 rounded-md border border-white/20">
                        &#123;&#123; checkin_qr &#125;&#125;
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-300 pt-2">
                    <span>Target Segment: <strong>All Accepted Teams (312)</strong></span>
                    <span className="text-cyan-400 font-semibold">1-Click Dispatch →</span>
                  </div>
                </div>

                {/* Overlapping floating telemetry chip */}
                <div className="absolute -top-6 -left-4 sm:-left-6 bg-white rounded-2xl border border-[#E5E6F0] shadow-xl p-3.5 hidden sm:flex items-center gap-3 animate-float-reverse z-10">
                  <div className="w-8 h-8 rounded-lg bg-[#4155BA]/15 text-[#4155BA] flex items-center justify-center font-bold">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#11193C]">94% Open Rate</div>
                    <div className="text-[10px] text-[#414755]">Within 15 minutes of blast</div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Narrative */}
            <div className="lg:col-span-5 order-1 lg:order-2 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-[#4155BA] uppercase">
                  Pillar 02 / Outreach
                </span>
                <Badge variant="secondary" size="sm">Automated Mail</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-[#11193C] tracking-tight leading-tight">
                Context-Aware Email & Live Broadcasts
              </h3>

              <p className="text-base text-[#414755] leading-relaxed">
                Send segmented announcements, dynamic QR passes, and venue shift alerts in seconds without hitting bounce limits or manual mail merge errors.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#4155BA]/10 text-[#4155BA] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Merge variables</strong> dynamically injecting table IDs and personalized access passes.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#4155BA]/10 text-[#4155BA] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Pre-scheduled triggers</strong> dispatching countdown briefings as each round begins.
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
                <span className="text-xs font-mono font-bold tracking-widest text-[#0056C4] uppercase">
                  Pillar 03 / Evaluation
                </span>
                <Badge variant="blue" size="sm">Digital Rubrics</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-[#11193C] tracking-tight leading-tight">
                Transparent Digital Judging & Scorecards
              </h3>

              <p className="text-base text-[#414755] leading-relaxed">
                Provide judges with responsive mobile scoring rubrics. Eliminate manual spreadsheet math and instantly compute normalized rankings with automated tie-breaking.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#0056C4]/10 text-[#0056C4] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Custom evaluation rubrics</strong> with sliders for code quality, innovation & UX.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#0056C4]/10 text-[#0056C4] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Real-time consensus detection</strong> highlighting discrepancy flags between judges.
                  </div>
                </div>
              </div>
            </div>

            {/* Right Visual: Live Rubric Component */}
            <div className="lg:col-span-7 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                
                <div className="bg-[#FBF8FF] rounded-3xl p-6 sm:p-8 border border-[#E5E6F0] shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E5E6F0]">
                    <div>
                      <div className="text-xs font-bold text-[#11193C]">Live Scorecard: Team ApexAI</div>
                      <div className="text-[11px] text-[#414755]">Evaluated by Dr. David Vance (Chair)</div>
                    </div>
                    <span className="text-xs font-bold text-[#0056C4] bg-white px-3 py-1 rounded-full border border-[#E5E6F0]">
                      28.5 / 30.0 Pts
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="flex justify-between text-[#414755] mb-1 font-medium">
                        <span>Technical Innovation & Depth (40%)</span>
                        <span className="font-bold text-[#11193C]">9.5</span>
                      </div>
                      <div className="h-2 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                        <div className="h-full bg-[#0056C4] rounded-full" style={{ width: '95%' }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#414755] mb-1 font-medium">
                        <span>Product Viability & Architecture (30%)</span>
                        <span className="font-bold text-[#11193C]">9.0</span>
                      </div>
                      <div className="h-2 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                        <div className="h-full bg-[#4155BA] rounded-full" style={{ width: '90%' }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[#414755] mb-1 font-medium">
                        <span>Presentation & Live Demo (30%)</span>
                        <span className="font-bold text-[#11193C]">10.0</span>
                      </div>
                      <div className="h-2 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                        <div className="h-full bg-[#8A3B91] rounded-full" style={{ width: '100%' }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-xl border border-[#E5E6F0] flex items-center justify-between text-xs font-medium">
                    <span className="text-emerald-700">✓ 5 of 5 Judges submitted</span>
                    <span className="font-bold text-[#11193C]">Podium Rank: #1</span>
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
                <div className="bg-gradient-to-br from-white to-[#FBF8FF] rounded-3xl p-7 sm:p-9 border-2 border-[#8A3B91]/30 shadow-2xl space-y-4 text-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#8A3B91]/10 rounded-bl-full pointer-events-none" />
                  
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#8A3B91]/10 text-[#8A3B91] flex items-center justify-center">
                    <Star className="w-7 h-7 fill-[#8A3B91]" />
                  </div>

                  <div className="text-[10px] font-bold tracking-widest text-[#8A3B91] uppercase">
                    Official Certificate of Excellence
                  </div>

                  <h4 className="text-2xl font-display font-extrabold text-[#11193C]">
                    Devon Vance
                  </h4>

                  <p className="text-xs text-[#414755] max-w-sm mx-auto leading-relaxed">
                    Recognized as <strong>Grand Champion (1st Place)</strong> at TechFest 2026 for breakthrough AI systems architecture.
                  </p>

                  <div className="pt-4 border-t border-[#E5E6F0] flex items-center justify-around text-[10px] text-[#414755]">
                    <div>
                      <div className="font-bold text-[#11193C]">Dr. K. Sharma</div>
                      <div>Convener</div>
                    </div>
                    <div className="flex flex-col items-center">
                      <QrCode className="w-5 h-5 text-[#0056C4] mb-0.5" />
                      <span className="font-mono text-[9px]">ID: EF-2026-9841</span>
                    </div>
                    <div>
                      <div className="font-bold text-[#11193C]">Prof. D. Vance</div>
                      <div>Jury Chair</div>
                    </div>
                  </div>
                </div>

                {/* Overlapping Batch status chip */}
                <div className="absolute -bottom-6 -right-4 sm:-right-6 bg-white rounded-2xl border border-[#E5E6F0] shadow-xl p-3.5 flex items-center gap-3 animate-float-slow z-10">
                  <div className="w-8 h-8 rounded-lg bg-[#8A3B91]/15 text-[#8A3B91] flex items-center justify-center font-bold">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#11193C]">1,248 Ready</div>
                    <div className="text-[10px] text-emerald-700 font-semibold">1-Click Dispatch Verified</div>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Narrative */}
            <div className="lg:col-span-5 order-1 lg:order-2 space-y-6 text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-widest text-[#8A3B91] uppercase">
                  Pillar 04 / Fulfillment
                </span>
                <Badge variant="purple" size="sm">Verification</Badge>
              </div>

              <h3 className="text-3xl sm:text-4xl font-display font-extrabold text-[#11193C] tracking-tight leading-tight">
                Instant Tamper-Proof Certificates
              </h3>

              <p className="text-base text-[#414755] leading-relaxed">
                Design custom certificates once. Auto-populate winner and participant badges with dynamic coordinate tokens and dispatch vector PDFs with permanent verification links.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#8A3B91]/10 text-[#8A3B91] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Cryptographic QR codes</strong> allowing recruiters and universities to verify authenticity.
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#8A3B91]/10 text-[#8A3B91] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-sm text-[#414755]">
                    <strong className="text-[#11193C]">Winner distinctions</strong> automatically applying special gold emblems to top rankers.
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
