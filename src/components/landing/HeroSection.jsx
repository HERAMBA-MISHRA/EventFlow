import React from 'react';
import { 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  Users, 
  Trophy, 
  Award, 
  Calendar, 
  Clock, 
  Search, 
  Filter, 
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Zap,
  BarChart3
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export function HeroSection() {
  const scrollToFeatures = (e) => {
    e.preventDefault();
    const element = document.querySelector('#features');
    if (element) {
      const navOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  const scrollToCTA = (e) => {
    e.preventDefault();
    const element = document.querySelector('#cta');
    if (element) {
      const navOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  const recentRegistrations = [
    { name: 'Aarav Mehta', team: 'NeuralHackers', college: 'MIT CS Society', track: 'AI & Data', status: 'Verified', time: '4m ago' },
    { name: 'Elena Rostova', team: 'SolanaSquad', college: 'Stanford Tech', track: 'Web3 & Security', status: 'Verified', time: '12m ago' },
    { name: 'Priya Sharma', team: 'EcoSprint', college: 'IIT Delhi Devs', track: 'CleanTech', status: 'Pending Review', time: '28m ago' },
  ];

  return (
    <section id="hero" className="relative pt-8 pb-20 md:pt-14 md:pb-28 overflow-hidden">
      {/* Background radial glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[550px] -z-10 pointer-events-none opacity-60">
        <div className="absolute -top-24 left-1/4 w-96 h-96 bg-[#0056C4]/12 rounded-full blur-3xl" />
        <div className="absolute top-12 right-1/4 w-96 h-96 bg-[#8A3B91]/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Hero Text Content (7 cols on lg) */}
          <div className="lg:col-span-7 flex flex-col items-start text-left space-y-6">
            
            {/* Eyebrow Label */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#E5E6F0] shadow-xs">
              <span className="flex h-2 w-2 rounded-full bg-[#0056C4] animate-pulse" />
              <span className="text-xs font-semibold tracking-wider uppercase text-[#0056C4]">
                ONE PLATFORM. COMPLETE EVENT MANAGEMENT.
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#11193C] tracking-tight leading-[1.12]">
              Plan. Conduct. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0056C4] via-[#4155BA] to-[#8A3B91]">
                Evaluate. Certify.
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-[#414755] leading-relaxed max-w-2xl font-normal">
              From the first registration to the final certificate, manage every stage of your event in one organized workspace.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2 w-full sm:w-auto">
              <Button
                href="#cta"
                onClick={scrollToCTA}
                variant="primary"
                size="lg"
                icon={ArrowRight}
                className="shadow-lg shadow-[#0056C4]/25"
              >
                Get Started →
              </Button>
              <Button
                href="#features"
                onClick={scrollToFeatures}
                variant="secondary"
                size="lg"
              >
                Explore Features
              </Button>
            </div>

            {/* Supporting Micro-Message */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4 text-sm text-[#414755]">
              <div className="flex items-center gap-2 font-medium text-[#11193C]">
                <CheckCircle2 className="w-4 h-4 text-[#0056C4]" />
                <span>Everything your event needs. Nothing you don't.</span>
              </div>
              <span className="hidden sm:inline text-[#E5E6F0]">•</span>
              <span className="text-xs text-[#414755]/80">Zero manual spreadsheets required</span>
            </div>

            {/* Trust Stat Pills */}
            <div className="pt-6 border-t border-[#E5E6F0]/80 w-full grid grid-cols-3 gap-4">
              <div>
                <div className="text-2xl font-bold text-[#11193C]">100%</div>
                <div className="text-xs font-medium text-[#414755]">Centralized Lifecycle</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-[#0056C4]">1-Click</div>
                <div className="text-xs font-medium text-[#414755]">Certificate Generation</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-[#8A3B91]">Real-time</div>
                <div className="text-xs font-medium text-[#414755]">Leaderboard & Scores</div>
              </div>
            </div>

          </div>

          {/* Right Column: Product Interface Preview (5 cols on lg) */}
          <div className="lg:col-span-5 w-full">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              
              {/* Outer decorative gradient glow */}
              <div className="absolute -inset-1.5 bg-gradient-to-tr from-[#0056C4]/25 via-[#4155BA]/20 to-[#8A3B91]/30 rounded-3xl blur-xl opacity-70 -z-10" />

              {/* Product Dashboard Card Container */}
              <div className="bg-white rounded-2xl border border-[#E5E6F0] shadow-2xl overflow-hidden text-left transition-all duration-300 hover:shadow-3xl">
                
                {/* Mock Window Header */}
                <div className="bg-[#F8F9FD] border-b border-[#E5E6F0] px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]/50" />
                    <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]/50" />
                    <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]/50" />
                    <span className="ml-2 text-xs font-semibold text-[#414755] tracking-tight">
                      eventflow.app/organizer/techfest-2026
                    </span>
                  </div>
                  <Badge variant="success" size="sm" dot>Live System</Badge>
                </div>

                {/* Dashboard Main Body */}
                <div className="p-5 space-y-5">
                  
                  {/* Event Title Banner */}
                  <div className="flex items-start justify-between pb-3 border-b border-[#E5E6F0]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-[#11193C]">TechFest 2026</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#0056C4]/10 text-[#0056C4]">
                          Annual Flagship
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#414755] mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#0056C4]" /> March 28–30, 2026
                        </span>
                        <span className="text-[#E5E6F0]">•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#8A3B91]" /> Registration Closes in 4d
                        </span>
                      </div>
                    </div>
                    <Badge variant="blue" size="sm">Round 2 Ready</Badge>
                  </div>

                  {/* High Level Metrics Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#FBF8FF] rounded-xl p-3 border border-[#E5E6F0]/80">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#414755]">Total Participants</span>
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      </div>
                      <div className="text-xl font-bold text-[#11193C] mt-1">1,248 <span className="text-xs font-normal text-[#414755]">/ 1,500</span></div>
                      <div className="mt-2 w-full bg-[#E5E6F0] h-1.5 rounded-full overflow-hidden">
                        <div className="bg-[#0056C4] h-full rounded-full" style={{ width: '83.2%' }}></div>
                      </div>
                      <div className="flex justify-between text-[10px] text-[#414755] mt-1">
                        <span>83% Capacity</span>
                        <span className="text-emerald-700 font-semibold">+18% today</span>
                      </div>
                    </div>

                    <div className="bg-[#FBF8FF] rounded-xl p-3 border border-[#E5E6F0]/80">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#414755]">Registered Teams</span>
                        <Users className="w-3.5 h-3.5 text-[#8A3B91]" />
                      </div>
                      <div className="text-xl font-bold text-[#11193C] mt-1">312</div>
                      <div className="mt-2 flex items-center gap-1 text-[11px] text-[#414755]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>284 Verified</span>
                        <span className="mx-1 text-[#E5E6F0]">|</span>
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        <span>28 Pending</span>
                      </div>
                      <div className="text-[10px] text-[#8A3B91] font-medium mt-1">
                        4 Multi-Disciplinary Tracks
                      </div>
                    </div>
                  </div>

                  {/* Upcoming Event Schedule Banner */}
                  <div className="bg-gradient-to-r from-[#0056C4]/5 to-[#8A3B91]/5 rounded-xl p-3 border border-[#0056C4]/15 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-white shadow-xs border border-[#E5E6F0] flex items-center justify-center shrink-0">
                        <Trophy className="w-4 h-4 text-[#0056C4]" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#11193C]">Upcoming: Grand Keynote & Hackathon Kickoff</div>
                        <div className="text-[11px] text-[#414755]">Main Auditorium • Sat, 10:00 AM • 450 RSVPs</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0056C4] bg-white px-2 py-1 rounded border border-[#E5E6F0] shrink-0">
                      Syncs to Calendar
                    </span>
                  </div>

                  {/* Recent Activity / Participant Stream */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#11193C]">
                        Recent Registrations
                      </span>
                      <span className="text-[11px] font-semibold text-[#0056C4] hover:underline cursor-pointer">
                        View All (1,248)
                      </span>
                    </div>

                    <div className="space-y-2">
                      {recentRegistrations.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9FD] hover:bg-[#F3F4FB] border border-[#E5E6F0]/60 transition-colors text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#0056C4] to-[#4155BA] text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                              {item.name.charAt(0)}
                            </div>
                            <div className="truncate">
                              <div className="font-semibold text-[#11193C] truncate">{item.name} <span className="font-normal text-[#414755]">({item.team})</span></div>
                              <div className="text-[10px] text-[#414755] truncate">{item.college} • <span className="text-[#0056C4]">{item.track}</span></div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              item.status === 'Verified'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {item.status}
                            </span>
                            <span className="text-[10px] text-[#414755]/70">{item.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Action Footer inside Card */}
                  <div className="pt-2 flex items-center justify-between text-xs border-t border-[#E5E6F0]">
                    <div className="flex items-center gap-2 text-[#414755]">
                      <Award className="w-3.5 h-3.5 text-[#8A3B91]" />
                      <span>Certificates: <strong>3 Auto-rules active</strong></span>
                    </div>
                    <span className="text-[#0056C4] font-medium text-[11px] flex items-center gap-0.5">
                      Open Evaluation Grid <ChevronRight className="w-3 h-3" />
                    </span>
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
