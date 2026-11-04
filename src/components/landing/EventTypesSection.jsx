import React from 'react';
import { 
  Laptop, 
  Code2, 
  Presentation, 
  GraduationCap, 
  Users2, 
  Sparkles,
  ArrowUpRight,
  Flame,
  CheckCircle
} from 'lucide-react';
import { Badge } from '../ui/Badge';

export function EventTypesSection() {
  const eventTypes = [
    {
      title: 'Hackathons',
      icon: Laptop,
      badge: 'Multi-Track',
      color: 'blue',
      description: 'Streamline team registrations, mentor matching, milestone project submissions, and multi-round judging tables.',
      highlights: ['Team formation tools', 'GitHub repo links', 'Round rubrics'],
    },
    {
      title: 'Coding Competitions',
      icon: Code2,
      badge: 'High Velocity',
      color: 'purple',
      description: 'Manage algorithmic contests, timed solve challenges, automated leaderboards, and immediate qualification checks.',
      highlights: ['Automated score tie-breaks', 'Time penalties', 'Instant ranking'],
    },
    {
      title: 'Pitching Competitions',
      icon: Presentation,
      badge: 'Panel Scoring',
      color: 'secondary',
      description: 'Orchestrate startup sprints, investor panels, pitch deck uploads, and weighted evaluation across market, tech, and viability.',
      highlights: ['Deck attachments', 'Weighted rubrics', 'Judge feedback notes'],
    },
    {
      title: 'Workshops & Sessions',
      icon: GraduationCap,
      badge: 'Cap Controlled',
      color: 'blue',
      description: 'Host masterclasses with limited seats, instant waitlists, pre-requisite material sharing, and quick check-in QR codes.',
      highlights: ['Capacity capping', 'Attendance tracking', 'Resource links'],
    },
    {
      title: 'Ambassador Events',
      icon: Users2,
      badge: 'Campus Outreach',
      color: 'purple',
      description: 'Empower student campus ambassadors with dedicated referral tracking, registration leaderboards, and automated recognition.',
      highlights: ['Referral links', 'Campus quotas', 'Reward tier tracking'],
    },
    {
      title: 'College Festivals',
      icon: Sparkles,
      badge: 'All-in-One',
      color: 'secondary',
      description: 'Coordinate university-wide symposiums, multi-department academic events, and cultural competitions from a central hub.',
      highlights: ['Department schedules', 'Multi-venue maps', 'Universal passes'],
    },
  ];

  return (
    <section id="event-types" className="py-20 md:py-28 bg-[#FBF8FF] relative border-t border-[#E5E6F0]">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0056C4]/10 border border-[#0056C4]/20 text-[#0056C4] text-xs font-semibold uppercase tracking-wider">
            Versatile Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#11193C] tracking-tight">
            Built for Every Kind of Event
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed">
            Whether you're hosting a hackathon or a workshop, EventFlow keeps everything organized.
          </p>
        </div>

        {/* Responsive Grid of Event Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {eventTypes.map((item, idx) => {
            const IconComponent = item.icon;
            return (
              <div
                key={idx}
                className="group relative bg-white rounded-2xl p-7 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#0056C4]/10 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
              >
                {/* Top Card Bar */}
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-xl bg-[#F8F9FD] group-hover:bg-[#0056C4]/10 border border-[#E5E6F0] group-hover:border-[#0056C4]/30 flex items-center justify-center transition-colors duration-200">
                      <IconComponent className="w-6 h-6 text-[#0056C4] group-hover:text-[#0056C4] transition-colors" />
                    </div>
                    <Badge variant={item.color} size="sm">
                      {item.badge}
                    </Badge>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-xl font-bold text-[#11193C] group-hover:text-[#0056C4] transition-colors flex items-center gap-1.5 mb-2.5">
                    <span>{item.title}</span>
                    <ArrowUpRight className="w-4 h-4 opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-all text-[#0056C4]" />
                  </h3>
                  
                  <p className="text-sm text-[#414755] leading-relaxed mb-6 font-normal">
                    {item.description}
                  </p>
                </div>

                {/* Bottom Feature Micro-Tags */}
                <div className="pt-4 border-t border-[#E5E6F0]/80">
                  <div className="flex flex-wrap gap-1.5">
                    {item.highlights.map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#414755] bg-[#F8F9FD] px-2.5 py-1 rounded-md border border-[#E5E6F0]/70"
                      >
                        <CheckCircle className="w-3 h-3 text-[#0056C4]/80" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Accent border bottom hover line */}
                <div className="absolute bottom-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-[#0056C4] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
