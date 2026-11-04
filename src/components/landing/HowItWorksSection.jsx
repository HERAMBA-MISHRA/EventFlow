import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  PlusCircle, 
  Users, 
  Trophy, 
  CheckCircle2, 
  Sparkles, 
  Calendar, 
  ArrowRight,
  ShieldCheck,
  Award
} from 'lucide-react';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function HowItWorksSection() {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef(null);

  const steps = [
    {
      num: '01',
      title: 'Create Your Event',
      badge: '5 Minute Setup',
      desc: 'Set up your event identity, configure submission tracks, establish team limits, and publish a branded registration portal with one click.',
      color: '#0056C4',
      highlights: ['Customizable form fields & track logic', 'Automated domain & student ID verification', 'Live embeddable website widget & QR poster'],
      previewData: {
        header: 'New Event Blueprint',
        status: 'Ready to Launch',
        item1: 'Track: Autonomous AI Agents',
        item2: 'Max Capacity: 1,500 Participants',
        badge: 'Portal Published'
      }
    },
    {
      num: '02',
      title: 'Manage Participants & Evaluate',
      badge: 'Live Operations',
      desc: 'Collect entries, manage team formations, broadcast targeted updates, and empower judges with synchronized digital scorecards.',
      color: '#4155BA',
      highlights: ['Contactless QR code attendee check-in', '1-click email updates segmented by track', 'Digital evaluation rubrics with consensus math'],
      previewData: {
        header: 'Round 2 Evaluation Live',
        status: '16/18 Judges In',
        item1: 'Leaderboard: ApexAI (96.4 pts)',
        item2: 'Avg Score Discrepancy: < 1.2 pts',
        badge: 'Tie-Breaks Active'
      }
    },
    {
      num: '03',
      title: 'Publish Results & Certify',
      badge: 'Grand Finale',
      desc: 'Lock official rankings, celebrate winners on live podium screens, and automatically generate and distribute cryptographically verifiable certificates.',
      color: '#8A3B91',
      highlights: ['Public verified winner leaderboard', 'Auto-rendered 300 DPI vector PDF certificates', 'Tamper-proof permanent QR verification URLs'],
      previewData: {
        header: 'Certificate Distribution Engine',
        status: '1,248 Rendered',
        item1: 'Winner Certificates: 12 Dispatched',
        item2: 'Verification: SHA-256 Signatures Bound',
        badge: '100% Delivered'
      }
    },
  ];

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.timeline-step-card',
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.2,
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
      id="how-it-works" 
      className="py-24 md:py-36 bg-[#FBF8FF] relative border-t border-[#E5E6F0] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-4xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#8A3B91]/10 border border-[#8A3B91]/20 text-[#8A3B91] text-xs font-bold uppercase tracking-widest">
            Streamlined Execution
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-[#11193C] tracking-tight leading-[1.05]">
            From the First Click <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0056C4] via-[#4155BA] to-[#8A3B91]">
              to the Final Celebration.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed max-w-2xl mx-auto font-normal">
            No messy spreadsheets or disjointed tools. A predictable, unified three-phase workflow engineered for high-stakes college events.
          </p>
        </div>

        {/* Connected Journey Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
          
          {/* Subtle Desktop Connecting Progression Rail */}
          <div className="hidden lg:block absolute top-12 left-1/6 right-1/6 h-[2px] bg-gradient-to-r from-[#0056C4] via-[#4155BA] to-[#8A3B91] opacity-30 -z-0" />

          {steps.map((step, index) => {
            const isSelected = activeStep === index;
            return (
              <div
                key={step.num}
                onClick={() => setActiveStep(index)}
                className={`timeline-step-card cursor-pointer rounded-3xl p-8 border transition-all duration-300 flex flex-col justify-between group relative ${
                  isSelected
                    ? 'bg-white border-[#0056C4] shadow-2xl shadow-[#0056C4]/10 -translate-y-2'
                    : 'bg-white/80 border-[#E5E6F0] hover:bg-white hover:border-[#CCD0E2] shadow-sm hover:shadow-md'
                }`}
              >
                <div>
                  {/* Step Top Bar */}
                  <div className="flex items-center justify-between mb-8">
                    <span 
                      className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-extrabold text-base text-white shadow-md transition-transform group-hover:scale-105"
                      style={{ backgroundColor: step.color }}
                    >
                      {step.num}
                    </span>
                    <Badge variant={index === 0 ? 'blue' : index === 1 ? 'secondary' : 'purple'} size="sm">
                      {step.badge}
                    </Badge>
                  </div>

                  {/* Step Title & Description */}
                  <h3 className="text-2xl font-display font-bold text-[#11193C] mb-3 group-hover:text-[#0056C4] transition-colors">
                    {step.title}
                  </h3>

                  <p className="text-sm text-[#414755] leading-relaxed mb-6 font-normal">
                    {step.desc}
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2 mb-6">
                    {step.highlights.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-[#414755]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#0056C4] mt-0.5" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step Micro-Preview Widget */}
                <div className="pt-4 border-t border-[#E5E6F0] bg-[#F8F9FD] rounded-2xl p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-[#11193C] pb-1 border-b border-[#E5E6F0]/60">
                    <span>{step.previewData.header}</span>
                    <span className="text-[10px] text-[#0056C4] font-semibold">{step.previewData.badge}</span>
                  </div>
                  <div className="text-[11px] text-[#414755] flex justify-between">
                    <span>{step.previewData.item1}</span>
                  </div>
                  <div className="text-[11px] text-[#414755] flex justify-between">
                    <span>{step.previewData.item2}</span>
                  </div>
                </div>

                {/* Large Background Watermark Number */}
                <div className="absolute top-4 right-4 text-6xl font-display font-black text-[#11193C]/[0.03] select-none pointer-events-none">
                  {step.num}
                </div>
              </div>
            );
          })}

        </div>

      </div>
    </section>
  );
}
