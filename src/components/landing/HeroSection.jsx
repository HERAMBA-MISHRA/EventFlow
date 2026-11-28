import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  ArrowRight, 
  Trophy, 
  Award, 
  CheckCircle2, 
  TrendingUp, 
  Sliders, 
  QrCode,
  Star
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function HeroSection() {
  const compRef = useRef(null);
  const headlineRef = useRef(null);
  const compositionRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // 1. Staggered headline entrance
      gsap.fromTo(
        '.hero-line',
        { y: 60, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.1,
          stagger: 0.16,
          ease: 'power3.out',
        }
      );

      // 2. Eyebrow badge and subtitle fade in
      gsap.fromTo(
        ['.hero-badge', '.hero-sub', '.hero-ctas', '.hero-micro'],
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power2.out',
          delay: 0.3,
        }
      );

      // 3. Floating cards sequential depth entrance
      gsap.fromTo(
        '.hero-float-card',
        { y: 80, opacity: 0, scale: 0.92 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.3,
          stagger: 0.15,
          ease: 'expo.out',
          delay: 0.45,
        }
      );

      // 4. Parallax shift on scroll for floating cards
      gsap.to('.hero-float-parallax-1', {
        y: -40,
        scrollTrigger: {
          trigger: compRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.2,
        },
      });

      gsap.to('.hero-float-parallax-2', {
        y: 45,
        scrollTrigger: {
          trigger: compRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.5,
        },
      });
    }, compRef);

    return () => ctx.revert();
  }, []);

  const handleScrollTo = (e, href) => {
    e.preventDefault();
    const element = document.querySelector(href);
    if (element) {
      const navOffset = 90;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  return (
    <section 
      ref={compRef}
      id="hero" 
      className="relative pt-28 pb-20 md:pt-36 md:pb-32 overflow-hidden bg-mesh-radial"
    >
      {/* Decorative ambient blurred orbs inspired by the EventFlow ribbon palette */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[650px] -z-10 pointer-events-none">
        <div className="absolute -top-10 left-10 w-[500px] h-[500px] bg-[#E64B24]/10 rounded-full blur-[120px] animate-pulse-soft" />
        <div className="absolute top-40 right-10 w-[450px] h-[450px] bg-[#A30D3B]/10 rounded-full blur-[140px] animate-pulse-soft" />
        <div className="absolute bottom-10 left-1/3 w-[380px] h-[380px] bg-[#E99B26]/8 rounded-full blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Eyebrow Badge */}
        <div className="hero-badge flex justify-center md:justify-start mb-6">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-brand-surface/90 backdrop-blur-md border border-brand-border shadow-xs">
            <span className="flex h-2 w-2 rounded-full bg-[#E64B24] animate-ping" />
            <span className="text-xs font-bold tracking-widest uppercase text-brand-strong">
              Plan. Conduct. Evaluate. Certify.
            </span>
            <span className="hidden sm:inline text-xs text-[#EBE6E2]">|</span>
            <span className="hidden sm:inline text-xs font-bold text-brand-muted">
              Full Lifecycle OS
            </span>
          </div>
        </div>

        {/* Hero Grid: Left Content (7 cols), Right Visual (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          
          {/* Left Column: Oversized Editorial Typography & Narrative */}
          <div className="lg:col-span-7 flex flex-col items-center md:items-start text-center md:text-left space-y-7 z-10">
            
            {/* Main Headline with Ribbon Brand Gradients */}
            <h1 
              ref={headlineRef}
              className="text-5xl sm:text-7xl lg:text-8xl font-display font-extrabold tracking-tight text-brand-text leading-[0.98]"
            >
              <span className="hero-line block">Your Events.</span>
              <span className="hero-line block text-brand-strong">Your Stage.</span>
              <span className="hero-line block text-ribbon-gradient">
                Everything in Flow.
              </span>
            </h1>

            {/* Description */}
            <p className="hero-sub text-lg sm:text-xl text-brand-muted leading-relaxed max-w-xl font-normal">
              One powerful workspace to manage every stage of your event — from the first registration to the final certificate.
            </p>

            {/* CTA Buttons with Brand Orange Primary */}
            <div className="hero-ctas flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto pt-2">
              <Button
                to="/signup"
                variant="heroPrimary"
                size="xl"
                icon={ArrowRight}
                className="group shadow-xl shadow-[#E64B24]/25"
              >
                Start Your Journey
              </Button>
              <Button
                href="#features"
                onClick={(e) => handleScrollTo(e, '#features')}
                variant="heroSecondary"
                size="xl"
              >
                Explore EventFlow
              </Button>
            </div>

            {/* Supporting Micro-Notes with Trust Metrics */}
            <div className="hero-micro pt-4 flex flex-wrap items-center justify-center md:justify-start gap-6 text-xs text-brand-muted font-semibold border-t border-brand-border w-full">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-accent" />
                <span>Zero spreadsheet chaos</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand-strong" />
                <span>Multi-criteria digital judging</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#E99B26]" />
                <span>Instant QR certificates</span>
              </div>
            </div>

          </div>

          {/* Right Column: Outcrowd-Inspired Multi-Layered Floating Composition */}
          <div 
            ref={compositionRef}
            className="lg:col-span-5 relative w-full pt-6 lg:pt-0"
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              
              {/* Outer decorative ambient gradient glow */}
              <div className="absolute -inset-4 bg-gradient-to-tr from-[#A30D3B]/20 via-[#E64B24]/20 to-[#E99B26]/20 rounded-[36px] blur-2xl opacity-75 -z-10" />

              {/* 1. Main Centerpiece Dashboard Card (Layer 1) */}
              <div className="hero-float-card relative bg-brand-surface/95 backdrop-blur-xl rounded-3xl border border-brand-border shadow-2xl p-6 space-y-5 text-left transform transition-transform duration-500 hover:rotate-0 -rotate-1">
                
                {/* Header Window Chrome */}
                <div className="flex items-center justify-between pb-3 border-b border-brand-border">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#E64B24]" />
                    <span className="w-3 h-3 rounded-full bg-[#E99B26]" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="ml-2 text-xs font-bold text-brand-text tracking-tight">
                      TechFest 2026 • Live Workspace
                    </span>
                  </div>
                  <Badge variant="orange" size="sm" dot>Round 2 Live</Badge>
                </div>

                {/* Event Key Stats Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-brand-bg border border-brand-border">
                    <div className="text-[0.6875rem] font-bold text-brand-muted">Verified Participants</div>
                    <div className="text-xl font-display font-extrabold text-brand-text mt-0.5">1,248</div>
                    <div className="mt-1 flex items-center gap-1 text-[0.625rem] text-emerald-800 font-bold">
                      <TrendingUp className="w-3 h-3 text-emerald-700" /> +18% past 24 hrs
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-brand-bg border border-brand-border">
                    <div className="text-[0.6875rem] font-bold text-brand-muted">Active Teams</div>
                    <div className="text-xl font-display font-extrabold text-brand-text mt-0.5">312</div>
                    <div className="mt-1 text-[0.625rem] text-brand-strong font-bold">
                      4 Innovation Tracks
                    </div>
                  </div>
                </div>

                {/* Live Activity Item */}
                <div className="p-3 rounded-2xl bg-brand-bg border border-[#E64B24]/15 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#A30D3B] via-[#E64B24] to-[#E99B26] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-brand-text">Keynote & Pitch Finalists</div>
                      <div className="text-[0.6875rem] text-brand-muted">Main Auditorium • Sat, 10:00 AM</div>
                    </div>
                  </div>
                  <span className="text-[0.625rem] font-bold text-brand-accent bg-brand-surface px-2 py-1 rounded-lg border border-brand-border">
                    450 RSVPs
                  </span>
                </div>

                {/* Mini Participant Live Row */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[0.6875rem] font-bold text-brand-muted uppercase tracking-wider">
                    <span>Recent Intake</span>
                    <span className="text-brand-accent cursor-pointer">Live Feed • 4m ago</span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-brand-surface border border-brand-border text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#E64B24]/10 text-brand-accent font-bold text-[0.625rem] flex items-center justify-center">
                        AM
                      </div>
                      <div>
                        <div className="font-bold text-brand-text text-[0.6875rem]">Aarav Mehta</div>
                        <div className="text-[0.625rem] text-brand-muted">Team NeuralHackers • MIT CS</div>
                      </div>
                    </div>
                    <span className="text-[0.625rem] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Verified
                    </span>
                  </div>
                </div>

              </div>

              {/* 2. Floating Card: Live Registration Counter & Circular Progress (Top Right) */}
              <div className="hero-float-card hero-float-parallax-1 absolute -top-10 -right-6 sm:-right-8 bg-brand-surface/95 backdrop-blur-xl rounded-2xl border border-brand-border shadow-xl p-4 hidden sm:flex items-center gap-3.5 z-20 animate-float-slow">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-[#EBE6E2]"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-brand-accent"
                      strokeDasharray="83, 100"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute text-[0.6875rem] font-extrabold text-brand-text">83%</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-text">Capacity Reached</div>
                  <div className="text-[0.6875rem] text-brand-muted">1,248 / 1,500 Seats</div>
                  <div className="text-[0.625rem] font-bold text-brand-accent">Auto-Waitlist On</div>
                </div>
              </div>

              {/* 3. Floating Card: Digital Judging Rubric Status (Top Left) */}
              <div className="hero-float-card hero-float-parallax-2 absolute top-1/3 -left-6 sm:-left-10 bg-brand-surface/95 backdrop-blur-xl rounded-2xl border border-brand-border shadow-xl p-3.5 hidden sm:flex items-center gap-3 z-20 animate-float-reverse">
                <div className="w-10 h-10 rounded-xl bg-[#A30D3B]/10 text-brand-strong flex items-center justify-center font-bold">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-text">Judge Consensus</div>
                  <div className="text-[0.6875rem] text-brand-muted">5 of 5 Panels Submitted</div>
                  <div className="flex items-center gap-1 text-[0.625rem] font-bold text-brand-strong">
                    <Star className="w-3 h-3 fill-[#E99B26] text-[#E99B26]" /> Rank #1: ApexAI (29.5/30)
                  </div>
                </div>
              </div>

              {/* 4. Floating Card: Official Tamper-Proof Certificate Badge (Bottom Right) */}
              <div className="hero-float-card absolute -bottom-8 -right-4 sm:-right-6 bg-brand-surface/95 backdrop-blur-xl rounded-2xl border border-[#A30D3B]/25 shadow-xl p-3.5 flex items-center gap-3 z-20 animate-float-slow">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#A30D3B] to-[#E64B24] text-white flex items-center justify-center shadow-sm">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-text">Certificate Ready</div>
                  <div className="text-[0.6875rem] text-brand-muted">Dean's Digital Signature</div>
                  <div className="flex items-center gap-1 text-[0.625rem] font-bold text-brand-accent">
                    <QrCode className="w-3 h-3" /> EventFlow verification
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

export default HeroSection;
