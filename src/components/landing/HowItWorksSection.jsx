import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  CheckCircle2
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
      color: '#A30D3B',
      badgeVariant: 'burgundy',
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
      color: '#E64B24',
      badgeVariant: 'orange',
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
      desc: 'Publish rankings, generate PDFs for eligible recipients, and send credentials linked to the EventFlow registry.',
      color: '#E99B26',
      badgeVariant: 'gold',
      highlights: ['Public published results', 'Printable PDF certificates', 'Individual QR verification links'],
      previewData: {
        header: 'Certificate Distribution Engine',
        status: '1,248 Rendered',
        item1: 'Winner Certificates: 12 Dispatched',
        item2: 'Verification: SHA-256 Signatures Bound',
        badge: 'Sample delivery status'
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
      className="py-24 md:py-36 bg-brand-bg relative border-t border-brand-border overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-4xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#E64B24]/10 border border-[#E64B24]/20 text-brand-accent text-xs font-bold uppercase tracking-widest">
            Streamlined Execution
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-brand-text tracking-tight leading-[1.05]">
            From the First Click <br />
            <span className="text-ribbon-gradient">
              to the Final Celebration.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-brand-muted leading-relaxed max-w-2xl mx-auto font-normal">
            No messy spreadsheets or disjointed tools. A predictable, unified three-phase workflow engineered for high-stakes college events.
          </p>
        </div>

        {/* Connected Journey Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative">
          
          {/* Ribbon Connecting Progression Rail on Desktop */}
          <div className="hidden lg:block absolute top-12 left-1/6 right-1/6 h-[3px] bg-gradient-to-r from-[#A30D3B] via-[#E64B24] to-[#E99B26] opacity-35 -z-0" />

          {steps.map((step, index) => {
            const isSelected = activeStep === index;
            return (
              <div
                key={step.num}
                onClick={() => setActiveStep(index)}
                className={`timeline-step-card cursor-pointer rounded-3xl p-8 border transition-all duration-300 flex flex-col justify-between group relative ${
                  isSelected
                    ? 'bg-brand-surface border-[#E64B24] shadow-2xl shadow-[#E64B24]/10 -translate-y-2'
                    : 'bg-brand-surface/85 border-brand-border hover:bg-brand-surface hover:border-brand-outline shadow-xs hover:shadow-md'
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
                    <Badge variant={step.badgeVariant} size="sm">
                      {step.badge}
                    </Badge>
                  </div>

                  {/* Step Title & Description */}
                  <h3 className="text-2xl font-display font-bold text-brand-text mb-3 group-hover:text-brand-accent transition-colors">
                    {step.title}
                  </h3>

                  <p className="text-sm text-brand-muted leading-relaxed mb-6 font-normal">
                    {step.desc}
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2 mb-6">
                    {step.highlights.map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-brand-muted">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-brand-accent mt-0.5" />
                        <span className="font-medium">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step Micro-Preview Widget */}
                <div className="pt-4 border-t border-brand-border bg-brand-bg rounded-2xl p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-brand-text pb-1 border-b border-brand-border">
                    <span>{step.previewData.header}</span>
                    <span className="text-[0.625rem] text-brand-accent font-bold">{step.previewData.badge}</span>
                  </div>
                  <div className="text-[0.6875rem] text-brand-muted flex justify-between font-medium">
                    <span>{step.previewData.item1}</span>
                  </div>
                  <div className="text-[0.6875rem] text-brand-muted flex justify-between font-medium">
                    <span>{step.previewData.item2}</span>
                  </div>
                </div>

                {/* Large Background Watermark Number */}
                <div className="absolute top-4 right-4 text-6xl font-display font-black text-brand-text/[0.03] select-none pointer-events-none">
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

export default HowItWorksSection;
