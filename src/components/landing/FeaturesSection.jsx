import React from 'react';
import { 
  ClipboardCheck, 
  Mail, 
  Scale, 
  Award, 
  CheckCircle2, 
  Send, 
  Sliders, 
  ShieldCheck, 
  FileCheck2, 
  QrCode, 
  Sparkles,
  Users,
  Eye,
  Star,
  ExternalLink
} from 'lucide-react';
import { Badge } from '../ui/Badge';

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 md:py-28 bg-white relative border-t border-[#E5E6F0]">
      {/* Background radial highlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-7xl h-[600px] -z-10 pointer-events-none opacity-40">
        <div className="absolute top-10 left-10 w-96 h-96 bg-[#0056C4]/8 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#8A3B91]/8 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#4155BA]/10 border border-[#4155BA]/20 text-[#4155BA] text-xs font-semibold uppercase tracking-wider">
            Comprehensive Capabilities
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#11193C] tracking-tight">
            Everything You Need to Run an Event
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed">
            Replace disconnected tools with one streamlined event management platform.
          </p>
        </div>

        {/* 4 Feature Cards Grid (2x2 on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          
          {/* Card 1: Smart Registration */}
          <div className="bg-[#FBF8FF] rounded-2xl p-7 sm:p-9 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#0056C4]/5 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#E5E6F0] shadow-xs flex items-center justify-center">
                  <ClipboardCheck className="w-6 h-6 text-[#0056C4]" />
                </div>
                <Badge variant="blue" size="sm">Stage 01 • Intake</Badge>
              </div>

              <h3 className="text-2xl font-bold text-[#11193C] mb-3 group-hover:text-[#0056C4] transition-colors">
                Smart Registration
              </h3>
              <p className="text-sm sm:text-base text-[#414755] leading-relaxed mb-6">
                Say goodbye to clunky Google Forms. Deploy clean, branded registration forms, handle solo or team submissions, and filter your participant database instantly.
              </p>

              {/* Bullet Features */}
              <ul className="space-y-2.5 mb-8 text-xs sm:text-sm text-[#414755]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Customizable registration forms</strong> with custom track selection & GitHub links</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Structured participant database</strong> searchable by college, year, and skills</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Organized registration management</strong> with capacity caps & instant check-in tags</span>
                </li>
              </ul>
            </div>

            {/* Visual Representation: Mini Form & Registration Data Component */}
            <div className="bg-white rounded-xl border border-[#E5E6F0] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E6F0] text-xs">
                <span className="font-semibold text-[#11193C] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#0056C4]" /> Intake Pipeline: Hackathon Track
                </span>
                <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                  Auto-Validating
                </span>
              </div>

              {/* Form Input Preview Fields */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-[#F8F9FD] p-2 rounded border border-[#E5E6F0]">
                  <span className="text-[#414755] block text-[10px]">Team Name</span>
                  <span className="font-medium text-[#11193C]">Algorand Builders</span>
                </div>
                <div className="bg-[#F8F9FD] p-2 rounded border border-[#E5E6F0]">
                  <span className="text-[#414755] block text-[10px]">Track Choice</span>
                  <span className="font-medium text-[#0056C4]">AI & Machine Learning</span>
                </div>
              </div>

              {/* Participant Bar Preview */}
              <div className="bg-[#FBF8FF] p-2.5 rounded-lg border border-[#E5E6F0] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#0056C4]/15 text-[#0056C4] font-bold text-[10px] flex items-center justify-center">
                    JD
                  </div>
                  <div>
                    <div className="font-medium text-[#11193C] text-[11px]">Jayden Daniels (Leader)</div>
                    <div className="text-[10px] text-[#414755]">Berkeley Engineering • GitHub Verified</div>
                  </div>
                </div>
                <Badge variant="blue" size="sm">Approved</Badge>
              </div>
            </div>
          </div>

          {/* Card 2: Automated Communication */}
          <div className="bg-[#FBF8FF] rounded-2xl p-7 sm:p-9 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#4155BA]/5 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#E5E6F0] shadow-xs flex items-center justify-center">
                  <Mail className="w-6 h-6 text-[#4155BA]" />
                </div>
                <Badge variant="secondary" size="sm">Stage 02 • Outreach</Badge>
              </div>

              <h3 className="text-2xl font-bold text-[#11193C] mb-3 group-hover:text-[#4155BA] transition-colors">
                Automated Communication
              </h3>
              <p className="text-sm sm:text-base text-[#414755] leading-relaxed mb-6">
                Keep every attendee informed without burning hours copying email threads. Send transactional tickets, venue updates, and round announcements at scale.
              </p>

              {/* Bullet Features */}
              <ul className="space-y-2.5 mb-8 text-xs sm:text-sm text-[#414755]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4155BA] shrink-0" />
                  <span><strong>Reusable email templates</strong> with merge tags for participant names and QR passes</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4155BA] shrink-0" />
                  <span><strong>Bulk participant communication</strong> segmenting by selected track, team, or round</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4155BA] shrink-0" />
                  <span><strong>Registration confirmation emails</strong> dispatched automatically with calendar invites</span>
                </li>
              </ul>
            </div>

            {/* Visual Representation: Email Template Composer & Delivery Widget */}
            <div className="bg-white rounded-xl border border-[#E5E6F0] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E6F0] text-xs">
                <span className="font-semibold text-[#11193C] flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-[#4155BA]" /> Broadcast Engine
                </span>
                <span className="text-[11px] text-[#4155BA] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> 99.8% Inbox Rate
                </span>
              </div>

              {/* Mock Email Subject & Dynamic Chips */}
              <div className="space-y-1.5 text-xs">
                <div className="text-[11px] text-[#414755]">Subject: <span className="font-semibold text-[#11193C]">Your Badge & Schedule for TechFest 2026</span></div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] bg-[#4155BA]/10 text-[#4155BA] px-2 py-0.5 rounded font-mono">
                    &#123;&#123; participant_name &#125;&#125;
                  </span>
                  <span className="text-[10px] bg-[#4155BA]/10 text-[#4155BA] px-2 py-0.5 rounded font-mono">
                    &#123;&#123; team_table_id &#125;&#125;
                  </span>
                  <span className="text-[10px] bg-[#4155BA]/10 text-[#4155BA] px-2 py-0.5 rounded font-mono">
                    &#123;&#123; checkin_qr &#125;&#125;
                  </span>
                </div>
              </div>

              {/* Delivery Stats preview */}
              <div className="bg-[#F8F9FD] p-2.5 rounded-lg border border-[#E5E6F0] flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-3">
                  <span><strong>1,248</strong> Sent</span>
                  <span className="text-[#E5E6F0]">|</span>
                  <span className="text-emerald-700 font-medium">1,180 Opened (94%)</span>
                </div>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-[#E5E6F0] font-medium text-[#414755]">
                  Instant Queue
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Transparent Judging */}
          <div className="bg-[#FBF8FF] rounded-2xl p-7 sm:p-9 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#0056C4]/5 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#E5E6F0] shadow-xs flex items-center justify-center">
                  <Scale className="w-6 h-6 text-[#0056C4]" />
                </div>
                <Badge variant="blue" size="sm">Stage 03 • Evaluation</Badge>
              </div>

              <h3 className="text-2xl font-bold text-[#11193C] mb-3 group-hover:text-[#0056C4] transition-colors">
                Transparent Judging
              </h3>
              <p className="text-sm sm:text-base text-[#414755] leading-relaxed mb-6">
                Eliminate biased tallying and spreadsheet confusion. Give judges a frictionless digital scorecard while the system computes normalized rankings automatically.
              </p>

              {/* Bullet Features */}
              <ul className="space-y-2.5 mb-8 text-xs sm:text-sm text-[#414755]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Custom evaluation criteria</strong> with weights (e.g., 40% Code, 30% Pitch, 30% UX)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Digital scorecards</strong> accessible on phone or tablet with instant offline sync</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0056C4] shrink-0" />
                  <span><strong>Automatic score calculation and rankings</strong> with real-time tie-breaking</span>
                </li>
              </ul>
            </div>

            {/* Visual Representation: Live Judge Rubric Widget */}
            <div className="bg-white rounded-xl border border-[#E5E6F0] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E6F0] text-xs">
                <span className="font-semibold text-[#11193C] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#0056C4]" /> Judge Rubric: Team Apex (Project MedAI)
                </span>
                <span className="font-bold text-[#0056C4] text-xs bg-[#0056C4]/10 px-2 py-0.5 rounded">
                  Score: 28.5 / 30
                </span>
              </div>

              {/* Scoring Sliders Mockup */}
              <div className="space-y-2 text-[11px]">
                <div>
                  <div className="flex justify-between text-[#414755] mb-1">
                    <span>Technical Architecture & Innovation (40%)</span>
                    <span className="font-bold text-[#11193C]">9.5 / 10</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                    <div className="h-full bg-[#0056C4] rounded-full" style={{ width: '95%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#414755] mb-1">
                    <span>UI/UX & Product Experience (30%)</span>
                    <span className="font-bold text-[#11193C]">9.0 / 10</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                    <div className="h-full bg-[#4155BA] rounded-full" style={{ width: '90%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#414755] mb-1">
                    <span>Pitch Delivery & Market Feasibility (30%)</span>
                    <span className="font-bold text-[#11193C]">10 / 10</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                    <div className="h-full bg-[#8A3B91] rounded-full" style={{ width: '100%' }}></div>
                  </div>
                </div>
              </div>

              {/* Live Leaderboard status pill */}
              <div className="bg-[#F8F9FD] p-2 rounded border border-[#E5E6F0] flex items-center justify-between text-[10px]">
                <span className="text-[#414755]">5 of 5 Judges Submitted</span>
                <span className="font-semibold text-emerald-700">Rank #1 (Preliminary Round)</span>
              </div>
            </div>
          </div>

          {/* Card 4: Instant Certificates */}
          <div className="bg-[#FBF8FF] rounded-2xl p-7 sm:p-9 border border-[#E5E6F0] shadow-sm hover:shadow-xl hover:shadow-[#8A3B91]/5 transition-all duration-300 flex flex-col justify-between group">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#E5E6F0] shadow-xs flex items-center justify-center">
                  <Award className="w-6 h-6 text-[#8A3B91]" />
                </div>
                <Badge variant="purple" size="sm">Stage 04 • Fulfillment</Badge>
              </div>

              <h3 className="text-2xl font-bold text-[#11193C] mb-3 group-hover:text-[#8A3B91] transition-colors">
                Instant Certificates
              </h3>
              <p className="text-sm sm:text-base text-[#414755] leading-relaxed mb-6">
                Stop designing individual certificates manually in Photoshop. Generate high-resolution, personalized certificates with tamper-proof verification links in seconds.
              </p>

              {/* Bullet Features */}
              <ul className="space-y-2.5 mb-8 text-xs sm:text-sm text-[#414755]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#8A3B91] shrink-0" />
                  <span><strong>Personalized certificate generation</strong> using modern SVG/PDF coordinate templates</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#8A3B91] shrink-0" />
                  <span><strong>Special winner certificates</strong> for 1st, 2nd, 3rd, and track honorees</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#8A3B91] shrink-0" />
                  <span><strong>Certificate distribution</strong> with one-click email blast and public verification URL</span>
                </li>
              </ul>
            </div>

            {/* Visual Representation: Miniature Certificate Card Mockup */}
            <div className="bg-white rounded-xl border border-[#E5E6F0] p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E5E6F0] text-xs">
                <span className="font-semibold text-[#11193C] flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5 text-[#8A3B91]" /> Certificate Engine
                </span>
                <span className="text-[11px] text-[#8A3B91] font-semibold">
                  Batch Dispatch: 1,248 Ready
                </span>
              </div>

              {/* Realistic Mini Certificate Card */}
              <div className="relative bg-gradient-to-br from-[#FBF8FF] to-white rounded-lg p-3.5 border-2 border-[#8A3B91]/30 text-center space-y-1 shadow-xs">
                <div className="w-7 h-7 mx-auto rounded-full bg-[#8A3B91]/15 text-[#8A3B91] flex items-center justify-center">
                  <Star className="w-4 h-4 fill-[#8A3B91]" />
                </div>
                <div className="text-[9px] tracking-widest uppercase font-semibold text-[#8A3B91]">
                  Certificate of Excellence
                </div>
                <div className="text-xs font-bold text-[#11193C]">
                  Aarav Mehta
                </div>
                <div className="text-[9px] text-[#414755]">
                  First Place Winner • TechFest 2026 Hackathon
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-[#E5E6F0] text-[8px] text-[#414755]">
                  <span>ID: EF-2026-TF9942</span>
                  <span className="flex items-center gap-0.5 text-[#0056C4]">
                    <QrCode className="w-2.5 h-2.5" /> Verified
                  </span>
                </div>
              </div>

              {/* Bottom one-click action pill */}
              <div className="flex items-center justify-between text-[11px] bg-[#F8F9FD] p-2 rounded border border-[#E5E6F0]">
                <span className="text-[#414755]">Templates: <strong>Winner & Participant</strong></span>
                <span className="text-[#8A3B91] font-semibold cursor-pointer">Dispatch All →</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
