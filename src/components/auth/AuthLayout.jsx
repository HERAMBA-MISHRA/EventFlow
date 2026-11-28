import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Sparkles, 
  CheckCircle2, 
  Trophy, 
  Users, 
  Award, 
  ShieldCheck, 
  Sliders,
  QrCode
} from 'lucide-react';
import { Badge } from '../ui/Badge';

export function AuthLayout({
  brandingTitle,
  brandingSubtitle,
  title,
  subtitle,
  children,
  isSignup = false,
}) {
  return (
    <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col justify-between selection:bg-[#E64B24]/15 selection:text-brand-accent overflow-x-hidden">
      
      {/* Top Mobile Bar (visible on < lg) */}
      <header className="lg:hidden w-full px-4 sm:px-6 py-4 flex items-center justify-between border-b border-brand-border bg-brand-surface/80 backdrop-blur-md sticky top-0 z-30">
        <Link to="/" className="flex items-center group" aria-label="Return to EventFlow Home">
          <img
            src="/brand/eventflow-logo.png"
            alt="EventFlow Logo"
            className="h-8 w-auto object-contain"
          />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-accent transition-colors py-1.5 px-3 rounded-full hover:bg-[#E64B24]/5"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Home</span>
        </Link>
      </header>

      {/* Main Two-Column Container */}
      <div className="flex-1 flex w-full">
        
        {/* Left Column: Visual Storytelling & Ribbon Branding (Desktop only) */}
        <aside
          className="hidden lg:flex lg:w-1/2 xl:w-5/12 relative overflow-hidden bg-gradient-to-br from-[#A30D3B] via-[#E64B24] to-[#E99B26] p-12 xl:p-16 flex-col justify-between text-white"
          aria-label="EventFlow Brand Highlights"
        >
          {/* Ambient decorative elements */}
          <div className="absolute top-0 right-0 -mt-16 -mr-16 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-96 h-96 bg-[#091B39]/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-grid-subtle opacity-10 pointer-events-none" />

          {/* Top: Logo & Back Link */}
          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="inline-block group focus:outline-none focus:ring-2 focus:ring-white rounded-xl" aria-label="EventFlow Home">
              <div className="bg-brand-surface/95 px-3.5 py-2 rounded-2xl shadow-sm transition-transform duration-200 group-hover:scale-105">
                <img
                  src="/brand/eventflow-logo.png"
                  alt="EventFlow Logo"
                  className="h-7 w-auto object-contain"
                />
              </div>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-bold text-white/90 hover:text-white bg-white/15 hover:bg-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/25 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to site</span>
            </Link>
          </div>

          {/* Middle: Narrative & Layered Dashboard Preview */}
          <div className="relative z-10 my-auto py-8 space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[0.6875rem] font-bold tracking-wider uppercase border border-white/20">
                <Sparkles className="w-3 h-3 text-amber-200" aria-hidden="true" />
                <span>Lifecycle Management OS</span>
              </div>
              <h2 className="text-3xl xl:text-4xl font-display font-extrabold tracking-tight leading-tight">
                {brandingTitle}
              </h2>
              <p className="text-sm xl:text-base text-white/90 leading-relaxed font-normal max-w-md">
                {brandingSubtitle}
              </p>
            </div>

            {/* Layered Decorative Dashboard Cards (Clearly Static Demo Content) */}
            <div className="space-y-3.5 max-w-md" aria-hidden="true">
              {/* Card 1: Active Event Intake */}
              <div className="bg-brand-surface/95 backdrop-blur-xl rounded-2xl p-4 text-brand-text shadow-xl border border-white/40 space-y-2.5 transition-transform duration-300 hover:translate-y-[-2px]">
                <div className="flex items-center justify-between pb-2 border-b border-brand-border">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#E64B24]/10 text-brand-accent flex items-center justify-center font-bold text-xs">
                      <Trophy className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-brand-text">TechFest 2026 • Live</span>
                  </div>
                  <span className="text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-[#E64B24]/10 text-brand-accent">
                    Static Demo Preview
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-brand-bg p-2.5 rounded-xl border border-brand-border">
                    <span className="text-[0.625rem] text-brand-muted block">Participants</span>
                    <span className="font-extrabold text-brand-text">1,248 / 1,500</span>
                    <span className="text-[9px] text-emerald-700 block font-bold">83% Capacity</span>
                  </div>
                  <div className="bg-brand-bg p-2.5 rounded-xl border border-brand-border">
                    <span className="text-[0.625rem] text-brand-muted block">Evaluation Grid</span>
                    <span className="font-extrabold text-brand-strong">16 / 18 In</span>
                    <span className="text-[9px] text-brand-strong block font-bold">Consensus Live</span>
                  </div>
                </div>
              </div>

              {/* Card 2: Floating Micro Consensus & Certificate Chips */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-brand-surface/90 backdrop-blur-md rounded-2xl p-3 text-brand-text border border-white/40 flex items-center gap-2.5 shadow-md">
                  <div className="w-8 h-8 rounded-xl bg-[#A30D3B]/10 text-brand-strong flex items-center justify-center shrink-0">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="text-[0.625rem] text-brand-muted">Jury Leaderboard</div>
                    <div className="text-xs font-bold text-brand-text truncate">#1 ApexAI (29.5)</div>
                  </div>
                </div>

                <div className="bg-brand-surface/90 backdrop-blur-md rounded-2xl p-3 text-brand-text border border-white/40 flex items-center gap-2.5 shadow-md">
                  <div className="w-8 h-8 rounded-xl bg-[#E99B26]/20 text-[#B8710B] flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="text-[0.625rem] text-brand-muted">Certificate Seal</div>
                    <div className="text-xs font-bold text-brand-text truncate">QR Verifiable</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom: Trust note */}
          <div className="relative z-10 pt-4 border-t border-white/20 flex items-center justify-between text-xs text-white/80">
            <span>Built for campus conveners & societies</span>
            <span>Plan • Conduct • Evaluate • Certify</span>
          </div>
        </aside>

        {/* Right Column: Authentication Form Canvas */}
        <main
          className="w-full lg:w-1/2 xl:w-7/12 flex items-center justify-center p-4 sm:p-8 lg:p-12 xl:p-16 relative"
          id="main-content"
        >
          {/* Top desktop home navigation */}
          <div className="hidden lg:flex absolute top-8 right-8 xl:right-12 items-center gap-4 text-xs font-semibold text-brand-muted">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 hover:text-brand-accent transition-colors py-1.5 px-3 rounded-full hover:bg-black/5"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to EventFlow</span>
            </Link>
          </div>

          {/* Form Card */}
          <div className="w-full max-w-md my-auto space-y-6">
            
            {/* Form Header */}
            <div className="space-y-1.5 text-left">
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-brand-text tracking-tight">
                {title}
              </h1>
              <p className="text-sm text-brand-muted leading-relaxed">
                {subtitle}
              </p>
            </div>

            {/* Form Surface */}
            <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 sm:p-8 shadow-sm">
              {children}
            </div>

            {/* Bottom Security Note */}
            <div className="text-center text-[0.6875rem] text-brand-muted space-y-1">
              <p>
                Protected by EventFlow security architecture.
              </p>
              <div className="flex items-center justify-center gap-3 text-xs">
                <span className="hover:text-brand-accent cursor-pointer">Privacy Notice</span>
                <span>•</span>
                <span className="hover:text-brand-accent cursor-pointer">Terms of Service</span>
              </div>
            </div>

          </div>
        </main>

      </div>
    </div>
  );
}

export default AuthLayout;
