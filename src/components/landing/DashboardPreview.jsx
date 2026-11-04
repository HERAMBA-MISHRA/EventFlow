import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  LayoutDashboard, 
  Users, 
  Scale, 
  Award, 
  Search, 
  Filter, 
  TrendingUp, 
  Clock, 
  Layers, 
  QrCode, 
  CheckCircle2,
  Star
} from 'lucide-react';
import { Badge } from '../ui/Badge';

gsap.registerPlugin(ScrollTrigger);

export function DashboardPreview() {
  const [activeTab, setActiveTab] = useState('overview');
  const sectionRef = useRef(null);
  const showcaseRef = useRef(null);

  const tabs = [
    { id: 'overview', name: 'Command Overview', icon: LayoutDashboard },
    { id: 'participants', name: 'Participant Roster', icon: Users },
    { id: 'judging', name: 'Judging Matrix', icon: Scale },
    { id: 'certificates', name: 'Certificate Studio', icon: Award },
  ];

  const participants = [
    { name: 'Devon Vance', team: 'ApexAI', college: 'Stanford University', track: 'AI & Neural Systems', status: 'Checked In', score: '96.4', qr: 'EF-9841' },
    { name: 'Mei Ling Tan', team: 'BlockPulse', college: 'MIT CS Club', track: 'Web3 & Distributed', status: 'Checked In', score: '94.8', qr: 'EF-9842' },
    { name: 'Rohan Deshmukh', team: 'BioSync', college: 'IIT Bombay', track: 'HealthTech & Bio', status: 'Checked In', score: '92.5', qr: 'EF-9843' },
    { name: 'Sarah Jenkins', team: 'CloudNova', college: 'UC Berkeley', track: 'Cloud Architecture', status: 'In Review', score: '89.2', qr: 'EF-9844' },
    { name: 'Kenji Sato', team: 'CyberShield', college: 'Tokyo Tech', track: 'Security & Privacy', status: 'Checked In', score: '88.7', qr: 'EF-9845' },
  ];

  const leaderboard = [
    { rank: 1, team: 'ApexAI', lead: 'Devon Vance', college: 'Stanford', score: 96.4, award: 'Grand Champion ($5,000)' },
    { rank: 2, team: 'BlockPulse', lead: 'Mei Ling Tan', college: 'MIT', score: 94.8, award: '1st Runner Up ($3,000)' },
    { rank: 3, team: 'BioSync', lead: 'Rohan Deshmukh', college: 'IIT Bombay', score: 92.5, award: '2nd Runner Up ($1,500)' },
    { rank: 4, team: 'CloudNova', lead: 'Sarah Jenkins', college: 'UC Berkeley', score: 89.2, award: 'Track Honoree' },
  ];

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        showcaseRef.current,
        { y: 80, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 1.2,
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
      id="showcase" 
      className="py-24 md:py-36 bg-white relative border-t border-[#EBE6E2] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-4xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#E64B24]/10 border border-[#E64B24]/20 text-[#E64B24] text-xs font-bold uppercase tracking-widest">
            Organizer Command Center
          </div>
          <h2 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold text-[#091B39] tracking-tight leading-[1.05]">
            One Platform. <br />
            <span className="text-ribbon-gradient">
              The Entire Event.
            </span>
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed max-w-2xl mx-auto font-normal">
            Experience the real-time operational dashboard engineered for high-concurrency college competitions and multi-track conferences.
          </p>
        </div>

        {/* Agency-Grade Interactive Software Canvas */}
        <div 
          ref={showcaseRef}
          className="bg-[#FCFAF8] rounded-3xl border border-[#EBE6E2] shadow-2xl overflow-hidden text-left"
        >
          {/* Top Window Bar */}
          <div className="bg-white border-b border-[#EBE6E2] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#E64B24]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#E99B26]" />
                <span className="w-3.5 h-3.5 rounded-full bg-emerald-500" />
              </div>
              <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-[#EBE6E2] text-xs font-bold text-[#091B39]">
                <span>Apex Hackathon 2026</span>
                <span className="text-[#EBE6E2]">•</span>
                <span className="text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                  Phase 3: Digital Judging Live
                </span>
              </div>
            </div>

            {/* Interactive Tab Switcher */}
            <div className="flex items-center gap-1 bg-[#F5F1ED] p-1.5 rounded-2xl border border-[#EBE6E2]">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#E64B24] shadow-xs'
                        : 'text-[#414755] hover:text-[#091B39]'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-[#414755]">
              <span>Convener: <strong className="text-[#091B39]">Dr. K. Sharma</strong></span>
              <div className="w-7 h-7 rounded-full bg-[#A30D3B] text-white flex items-center justify-center font-bold text-xs">
                KS
              </div>
            </div>
          </div>

          {/* Workspace Body */}
          <div className="p-6 sm:p-8 space-y-6">
            
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                {/* 4 Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-[#EBE6E2] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2 font-bold">
                      <span>Total Registrations</span>
                      <Users className="w-4 h-4 text-[#E64B24]" />
                    </div>
                    <div className="text-2xl font-display font-extrabold text-[#091B39]">1,420</div>
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-emerald-800 font-bold">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-700" /> 94.6% of 1,500 seat capacity
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#EBE6E2] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2 font-bold">
                      <span>Confirmed Teams</span>
                      <Layers className="w-4 h-4 text-[#A30D3B]" />
                    </div>
                    <div className="text-2xl font-display font-extrabold text-[#091B39]">355</div>
                    <div className="mt-2 text-[11px] text-[#414755] font-medium">
                      Avg. 4 members per team
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#EBE6E2] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2 font-bold">
                      <span>Judge Scorecards In</span>
                      <Scale className="w-4 h-4 text-[#E99B26]" />
                    </div>
                    <div className="text-2xl font-display font-extrabold text-[#091B39]">16 / 18</div>
                    <div className="mt-2 text-[11px] text-[#E64B24] font-bold">
                      88.8% Rubrics completed
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#EBE6E2] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2 font-bold">
                      <span>Certificates Ready</span>
                      <Award className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="text-2xl font-display font-extrabold text-[#091B39]">1,420</div>
                    <div className="mt-2 text-[11px] text-emerald-800 font-bold">
                      Automated templates bound
                    </div>
                  </div>
                </div>

                {/* Progress bar tracker */}
                <div className="bg-white p-6 rounded-2xl border border-[#EBE6E2] shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-display font-bold text-base text-[#091B39]">Active Event Timeline</h4>
                      <p className="text-xs text-[#414755]">Current Phase: Jury Scoring & Consensus Normalization</p>
                    </div>
                    <Badge variant="orange" size="md">Phase 3 of 4</Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-[#FCFAF8] p-3.5 rounded-xl border border-[#EBE6E2]">
                      <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Stage 1: Intake
                      </div>
                      <div className="text-xs text-[#414755] font-medium">1,420 Enrolled</div>
                    </div>

                    <div className="bg-[#FCFAF8] p-3.5 rounded-xl border border-[#EBE6E2]">
                      <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Stage 2: Check-In
                      </div>
                      <div className="text-xs text-[#414755] font-medium">1,385 QR Scanned</div>
                    </div>

                    <div className="bg-[#E64B24]/5 p-3.5 rounded-xl border border-[#E64B24]/30">
                      <div className="text-xs font-bold text-[#E64B24] flex items-center gap-1.5 mb-1">
                        <span className="w-2 h-2 rounded-full bg-[#E64B24] animate-ping" /> Stage 3: Judging
                      </div>
                      <div className="text-xs text-[#091B39] font-bold">16/18 Scorecards</div>
                    </div>

                    <div className="bg-[#FCFAF8] p-3.5 rounded-xl border border-[#EBE6E2] opacity-75">
                      <div className="text-xs font-bold text-[#414755] flex items-center gap-1.5 mb-1">
                        <Clock className="w-3.5 h-3.5" /> Stage 4: Certify
                      </div>
                      <div className="text-xs text-[#414755] font-medium">Podium Pending</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PARTICIPANTS */}
            {activeTab === 'participants' && (
              <div className="bg-white rounded-2xl border border-[#EBE6E2] p-6 shadow-xs space-y-4 animate-in fade-in-50 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EBE6E2]">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#414755]" />
                      <input
                        type="text"
                        readOnly
                        value="Search by name, college, or track..."
                        className="pl-9 pr-4 py-1.5 text-xs rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] text-[#414755] w-64 focus:outline-none"
                      />
                    </div>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EBE6E2] text-xs font-bold text-[#414755] bg-white">
                      <Filter className="w-3.5 h-3.5" /> Filter
                    </button>
                  </div>
                  <span className="text-xs font-bold text-[#E64B24]">
                    Export Verified Roster (1,420 CSV)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EBE6E2] text-[#414755] font-bold bg-[#FCFAF8]">
                        <th className="py-2.5 px-3">Participant & Team</th>
                        <th className="py-2.5 px-3">College / Institute</th>
                        <th className="py-2.5 px-3">Track</th>
                        <th className="py-2.5 px-3">Pass QR</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBE6E2]">
                      {participants.map((p, idx) => (
                        <tr key={idx} className="hover:bg-[#FCFAF8] transition-colors">
                          <td className="py-3 px-3">
                            <div className="font-bold text-[#091B39]">{p.name}</div>
                            <div className="text-[11px] text-[#E64B24] font-semibold">{p.team}</div>
                          </td>
                          <td className="py-3 px-3 text-[#414755] font-medium">{p.college}</td>
                          <td className="py-3 px-3 font-semibold text-[#414755]">{p.track}</td>
                          <td className="py-3 px-3 font-mono text-[11px] text-[#414755] flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5 text-[#E64B24]" /> {p.qr}
                          </td>
                          <td className="py-3 px-3">
                            <span className="bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-display font-extrabold text-[#091B39]">
                            {p.score} / 100
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: JUDGING MATRIX */}
            {activeTab === 'judging' && (
              <div className="bg-white rounded-2xl border border-[#EBE6E2] p-6 shadow-xs space-y-4 animate-in fade-in-50 duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-[#EBE6E2]">
                  <div>
                    <h4 className="font-display font-bold text-base text-[#091B39]">Normalized Live Leaderboard</h4>
                    <p className="text-xs text-[#414755]">Multi-judge consensus normalized across 4 innovation rubrics</p>
                  </div>
                  <Badge variant="orange" size="md">Top Finalists</Badge>
                </div>

                <div className="space-y-3">
                  {leaderboard.map((r) => (
                    <div
                      key={r.rank}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-display font-extrabold text-sm ${
                          r.rank === 1 ? 'bg-[#E99B26] text-white shadow-sm' :
                          r.rank === 2 ? 'bg-slate-300 text-slate-800' :
                          r.rank === 3 ? 'bg-[#C33E25] text-white' :
                          'bg-white text-[#414755] border border-[#EBE6E2]'
                        }`}>
                          #{r.rank}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-[#091B39]">
                            {r.team} <span className="font-normal text-xs text-[#414755]">({r.lead} • {r.college})</span>
                          </div>
                          <div className="text-xs text-[#E64B24] font-bold">{r.award}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center">
                        <div className="text-right">
                          <div className="text-xs text-[#414755] font-medium">Consensus Score</div>
                          <div className="text-lg font-display font-extrabold text-[#091B39]">{r.score} pts</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: CERTIFICATES */}
            {activeTab === 'certificates' && (
              <div className="bg-white rounded-2xl border border-[#EBE6E2] p-6 shadow-xs space-y-6 animate-in fade-in-50 duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-[#EBE6E2]">
                  <div>
                    <h4 className="font-display font-bold text-base text-[#091B39]">Batch Certificate Studio</h4>
                    <p className="text-xs text-[#414755]">300 DPI vector rendering with cryptographic signature binding</p>
                  </div>
                  <button className="px-4 py-2 text-xs font-bold rounded-full bg-[#E64B24] hover:bg-[#cf3e1a] text-white shadow-md cursor-pointer transition-colors">
                    Dispatch 1,420 Certificates
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  <div className="bg-[#FCFAF8] p-6 rounded-2xl border-2 border-dashed border-[#E64B24]/30 text-center space-y-2">
                    <div className="w-10 h-10 mx-auto rounded-full bg-[#E99B26]/15 text-[#E99B26] flex items-center justify-center">
                      <Star className="w-5 h-5 fill-[#E99B26]" />
                    </div>
                    <div className="text-[10px] font-bold tracking-widest text-[#A30D3B] uppercase">Official Recognition</div>
                    <h5 className="text-xl font-display font-extrabold text-[#091B39]">Devon Vance</h5>
                    <p className="text-xs text-[#414755] font-medium">Grand Champion Winner • TechFest 2026</p>
                    <div className="pt-3 flex justify-between text-[10px] text-[#414755] border-t border-[#EBE6E2] font-semibold">
                      <span>Dr. K. Sharma (Convener)</span>
                      <span className="font-mono text-[#E64B24]">eventflow.app/verify/EF-9841</span>
                    </div>
                  </div>

                  <div className="space-y-3 text-xs">
                    <h6 className="font-bold text-[#091B39]">Active Token Mapping</h6>
                    <div className="space-y-2">
                      <div className="flex justify-between p-2.5 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2]">
                        <span className="font-mono text-[#414755]">&#123;&#123; recipient_name &#125;&#125;</span>
                        <span className="font-bold text-[#E64B24]">Live Roster</span>
                      </div>
                      <div className="flex justify-between p-2.5 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2]">
                        <span className="font-mono text-[#414755]">&#123;&#123; award_title &#125;&#125;</span>
                        <span className="font-bold text-[#A30D3B]">Podium Rank</span>
                      </div>
                      <div className="flex justify-between p-2.5 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2]">
                        <span className="font-mono text-[#414755]">&#123;&#123; verification_hash &#125;&#125;</span>
                        <span className="font-bold text-emerald-800">Cryptographically Signed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </section>
  );
}

export default DashboardPreview;
