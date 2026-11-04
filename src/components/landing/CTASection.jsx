import React from 'react';
import { ArrowRight, CheckCircle2, Sparkles, Shield, Users, Layers } from 'lucide-react';
import { Button } from '../ui/Button';

export function CTASection() {
  return (
    <section id="cta" className="py-20 md:py-28 bg-[#FBF8FF] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main CTA Card with Brand Gradient Background */}
        <div className="relative rounded-3xl bg-gradient-to-br from-[#0056C4] via-[#4155BA] to-[#8A3B91] p-8 sm:p-14 lg:p-16 text-white shadow-2xl overflow-hidden">
          
          {/* Subtle background decorative shapes */}
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 bg-[#8A3B91]/30 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            
            {/* Top pill badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Empowering College Event Organizers
            </div>

            {/* Main CTA Heading */}
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Ready to Make Your Next Event Effortless?
            </h2>

            {/* Description */}
            <p className="text-base sm:text-lg lg:text-xl text-white/90 leading-relaxed font-normal max-w-2xl mx-auto">
              Bring registration, communication, evaluation and certification together with EventFlow.
            </p>

            {/* Action Buttons */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                variant="white"
                size="lg"
                icon={ArrowRight}
                iconPosition="right"
                className="w-full sm:w-auto shadow-xl"
                onClick={() => {}}
              >
                Get Started
              </Button>
              <Button
                variant="whiteOutline"
                size="lg"
                className="w-full sm:w-auto"
                href="#features"
              >
                Explore All Features
              </Button>
            </div>

            {/* Secondary Text */}
            <div className="pt-2 text-sm text-white/80 font-medium">
              "Your next great event starts here."
            </div>

            {/* Micro Feature Indicators */}
            <div className="pt-8 border-t border-white/20 flex flex-wrap items-center justify-center gap-6 text-xs text-white/90 font-medium">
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
