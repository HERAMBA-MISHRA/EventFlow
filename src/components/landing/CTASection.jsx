import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';

gsap.registerPlugin(ScrollTrigger);

export function CTASection() {
  const ctaRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cta-inner-card',
        { y: 60, opacity: 0, scale: 0.95 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: ctaRef.current,
            start: 'top 80%',
          },
        }
      );
    }, ctaRef);

    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={ctaRef}
      id="cta" 
      className="py-24 md:py-36 bg-[#FCFAF8] relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Immersive Closing Composition with EventFlow Ribbon Gradient */}
        <div className="cta-inner-card relative rounded-[40px] bg-gradient-to-br from-[#A30D3B] via-[#E64B24] to-[#E99B26] p-10 sm:p-16 lg:p-20 text-white shadow-3xl overflow-hidden text-center">
          
          {/* Ambient blurred glows */}
          <div className="absolute top-0 right-0 -mt-16 -mr-16 w-[450px] h-[450px] bg-white/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-[400px] h-[400px] bg-[#A30D3B]/40 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-grid-subtle opacity-10 pointer-events-none" />

          <div className="relative z-10 max-w-4xl mx-auto space-y-8">
            
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Generation Event Operations
            </div>

            {/* Oversized CTA Headline */}
            <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold tracking-tight leading-[1.05]">
              Make Your Next Event Unforgettable.
            </h2>

            {/* Supporting Text */}
            <p className="text-lg sm:text-2xl text-white/95 leading-relaxed font-normal max-w-2xl mx-auto">
              Bring your entire event journey together with EventFlow.
            </p>

            {/* Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                variant="white"
                size="xl"
                icon={ArrowRight}
                iconPosition="right"
                className="w-full sm:w-auto shadow-2xl text-[#E64B24]"
                onClick={() => {}}
              >
                Get Started
              </Button>
              <Button
                variant="whiteOutline"
                size="xl"
                className="w-full sm:w-auto text-white border-white/40"
                href="#features"
              >
                Explore All Capabilities
              </Button>
            </div>

            {/* Micro Feature Indicators */}
            <div className="pt-10 border-t border-white/20 flex flex-wrap items-center justify-center gap-8 text-xs text-white/90 font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Zero setup fee</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>No complex spreadsheet formulas</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Instant judge & team portals</span>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}

export default CTASection;
