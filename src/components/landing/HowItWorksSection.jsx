import React from 'react';
import { 
  PlusCircle, 
  Users, 
  Trophy, 
  ArrowRight, 
  CheckCircle,
  FileText,
  MailCheck,
  Award,
  Sparkles
} from 'lucide-react';
import { Badge } from '../ui/Badge';

export function HowItWorksSection() {
  const steps = [
    {
      step: '01',
      title: 'Create Your Event',
      subtitle: 'Set up your event, define its details and publish a customizable registration form.',
      icon: PlusCircle,
      color: '#0056C4',
      badgeColor: 'blue',
      badgeText: 'Setup in 5 Minutes',
      details: [
        'Define dates, venue & eligibility rules',
        'Build custom registration forms with team caps',
        'Generate shareable event link with QR poster',
      ],
      microTag: 'Instant Launch',
    },
    {
      step: '02',
      title: 'Manage & Evaluate',
      subtitle: 'Collect participants, communicate with them and conduct digital judging.',
      icon: Users,
      color: '#4155BA',
      badgeColor: 'secondary',
      badgeText: 'Live Coordination',
      details: [
        'Track RSVPs, teams & check-in status live',
        'Send broadcast emails & announcements in one click',
        'Empower judges with digital rubric scorecards',
      ],
      microTag: 'Real-Time Sync',
    },
    {
      step: '03',
      title: 'Announce & Certify',
      subtitle: 'Publish rankings, generate personalized certificates and celebrate your winners.',
      icon: Trophy,
      color: '#8A3B91',
      badgeColor: 'purple',
      badgeText: 'Frictionless Finale',
      details: [
        'Generate instant leaderboards & winner podiums',
        'Auto-populate personalized PDF/SVG certificates',
        'Distribute certificates via email with public verify URLs',
      ],
      microTag: 'Tamper-Proof',
    },
  ];

  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-[#FBF8FF] relative border-t border-[#E5E6F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8A3B91]/10 border border-[#8A3B91]/20 text-[#8A3B91] text-xs font-semibold uppercase tracking-wider">
            Simple 3-Step Lifecycle
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#11193C] tracking-tight">
            From Planning to Celebration
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed">
            EventFlow turns complicated manual event logistics into a calm, predictable, three-step journey.
          </p>
        </div>

        {/* Steps Container: Horizontal on desktop, Vertical with progress line on mobile */}
        <div className="relative">
          
          {/* Desktop Connecting Line */}
          <div className="hidden lg:block absolute top-1/2 left-[15%] right-[15%] -translate-y-16 h-0.5 bg-gradient-to-r from-[#0056C4] via-[#4155BA] to-[#8A3B91] opacity-30 -z-0" />

          {/* Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
            {steps.map((item, index) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl p-7 sm:p-8 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#0056C4]/10 transition-all duration-300 flex flex-col justify-between group relative"
                >
                  {/* Top Step Number Indicator & Icon */}
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <span 
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm text-white shadow-sm"
                          style={{ backgroundColor: item.color }}
                        >
                          {item.step}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-[#F8F9FD] border border-[#E5E6F0] flex items-center justify-center">
                          <IconComp className="w-5 h-5" style={{ color: item.color }} />
                        </div>
                      </div>
                      <Badge variant={item.badgeColor} size="sm">
                        {item.badgeText}
                      </Badge>
                    </div>

                    {/* Step Title */}
                    <h3 className="text-xl font-bold text-[#11193C] mb-3 group-hover:text-[#0056C4] transition-colors">
                      Step {item.step} — {item.title}
                    </h3>

                    {/* Step Subtitle */}
                    <p className="text-sm text-[#414755] leading-relaxed mb-6 font-normal">
                      {item.subtitle}
                    </p>
                  </div>

                  {/* Step Detailed Bullets */}
                  <div className="pt-6 border-t border-[#E5E6F0] space-y-2.5">
                    {item.details.map((detail, dIdx) => (
                      <div key={dIdx} className="flex items-start gap-2 text-xs text-[#414755]">
                        <CheckCircle className="w-4 h-4 shrink-0 text-[#0056C4] mt-0.5" />
                        <span>{detail}</span>
                      </div>
                    ))}

                    <div className="pt-2 flex justify-end">
                      <span className="text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded bg-[#F8F9FD] border border-[#E5E6F0] text-[#11193C]">
                        {item.microTag}
                      </span>
                    </div>
                  </div>

                  {/* Corner step indicator watermark */}
                  <div className="absolute top-4 right-4 text-5xl font-black text-[#11193C]/[0.03] select-none pointer-events-none">
                    {item.step}
                  </div>
                </div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
}
