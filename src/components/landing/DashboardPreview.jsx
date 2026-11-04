import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Scale, 
  Award, 
  BarChart3, 
  CheckCircle2, 
  Search, 
  Filter, 
  Download, 
  SlidersHorizontal,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Clock,
  Layers,
  FileCheck2,
  QrCode,
  Share2,
  Calendar
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function DashboardPreview() {
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', name: 'Event Overview', icon: LayoutDashboard },
    { id: 'participants', name: 'Participant Roster', icon: Users },
    { id: 'judging', name: 'Judging & Rankings', icon: Scale },
    { id: 'certificates', name: 'Certificate Studio', icon: Award },
  ];

  const participantsData = [
    { name: 'Devon Vance', team: 'ApexAI', college: 'Stanford University', track: 'Artificial Intelligence', status: 'Checked In', score: '96.4', qr: 'EF-9841' },
    { name: 'Mei Ling Tan', team: 'BlockPulse', college: 'MIT CS Club', track: 'Web3 & Distributed Systems', status: 'Checked In', score: '94.8', qr: 'EF-9842' },
    { name: 'Rohan Deshmukh', team: 'BioSync', college: 'IIT Bombay Tech', track: 'HealthTech & Bio', status: 'Checked In', score: '92.5', qr: 'EF-9843' },
    { name: 'Sarah Jenkins', team: 'CloudNova', college: 'UC Berkeley', track: 'Cloud Architecture', status: 'In Review', score: '89.2', qr: 'EF-9844' },
    { name: 'Kenji Sato', team: 'CyberShield', college: 'Tokyo Institute of Tech', track: 'Security & Privacy', status: 'Checked In', score: '88.7', qr: 'EF-9845' },
  ];

  const rankings = [
    { rank: 1, team: 'ApexAI', track: 'AI & Data', lead: 'Devon Vance', college: 'Stanford', score: 96.4, award: 'Grand Champion ($5,000)' },
    { rank: 2, team: 'BlockPulse', track: 'Web3', lead: 'Mei Ling Tan', college: 'MIT', score: 94.8, award: 'First Runner Up ($3,000)' },
    { rank: 3, team: 'BioSync', track: 'HealthTech', lead: 'Rohan Deshmukh', college: 'IIT Bombay', score: 92.5, award: 'Second Runner Up ($1,500)' },
    { rank: 4, team: 'CloudNova', track: 'Cloud', lead: 'Sarah Jenkins', college: 'UC Berkeley', score: 89.2, award: 'Special Track Honoree' },
  ];

  return (
    <section id="about" className="py-20 md:py-28 bg-white relative border-t border-[#E5E6F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0056C4]/10 border border-[#0056C4]/20 text-[#0056C4] text-xs font-semibold uppercase tracking-wider">
            Inside the Platform
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#11193C] tracking-tight">
            Your Entire Event. One Workspace.
          </h2>
          <p className="text-base sm:text-lg text-[#414755] leading-relaxed">
            Stay in control with an organized workspace designed to make event management effortless.
          </p>
        </div>

        {/* Dashboard Shell / Browser Window Container */}
        <div className="bg-[#FBF8FF] rounded-3xl border border-[#E5E6F0] shadow-2xl overflow-hidden">
          
          {/* Top Chrome / Window Bar */}
          <div className="bg-white border-b border-[#E5E6F0] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#FF5F56] inline-block" />
                <span className="w-3 h-3 rounded-full bg-[#FFBD2E] inline-block" />
                <span className="w-3 h-3 rounded-full bg-[#27C93F] inline-block" />
              </div>
              <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-[#E5E6F0] text-xs font-medium text-[#414755]">
                <span className="font-bold text-[#11193C]">Apex Hackathon 2026</span>
                <span className="text-[#E5E6F0]">•</span>
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-semibold text-[10px]">
                  Evaluation Phase Live
                </span>
              </div>
            </div>

            {/* Quick interactive tab switcher */}
            <div className="flex items-center gap-1 bg-[#F3F4FB] p-1 rounded-xl border border-[#E5E6F0] overflow-x-auto max-w-full">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                      isActive
                        ? 'bg-white text-[#0056C4] shadow-xs font-semibold'
                        : 'text-[#414755] hover:text-[#11193C]'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs text-[#414755]">Organizer: <strong>Dr. K. Sharma</strong> (Convener)</span>
              <div className="w-7 h-7 rounded-full bg-[#0056C4] text-white flex items-center justify-center font-bold text-xs">
                KS
              </div>
            </div>
          </div>

          {/* Main Workspace Body */}
          <div className="p-4 sm:p-6 lg:p-8 space-y-6">
            
            {/* TAB 1: OVERVIEW & ANALYTICS */}
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-in fade-in-50 duration-200">
                {/* 4 Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2">
                      <span>Total Registrations</span>
                      <Users className="w-4 h-4 text-[#0056C4]" />
                    </div>
                    <div className="text-2xl font-bold text-[#11193C]">1,420</div>
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-emerald-700">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>94.6% of 1,500 seat capacity</span>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2">
                      <span>Teams Confirmed</span>
                      <Layers className="w-4 h-4 text-[#4155BA]" />
                    </div>
                    <div className="text-2xl font-bold text-[#11193C]">355</div>
                    <div className="mt-2 text-[11px] text-[#414755]">
                      Avg. 4 members per team
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2">
                      <span>Judges Submissions</span>
                      <Scale className="w-4 h-4 text-[#8A3B91]" />
                    </div>
                    <div className="text-2xl font-bold text-[#11193C]">16 / 18</div>
                    <div className="mt-2 text-[11px] text-[#8A3B91] font-medium">
                      88.8% Rubrics completed
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#414755] mb-2">
                      <span>Certificates Ready</span>
                      <Award className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-bold text-[#11193C]">1,420</div>
                    <div className="mt-2 text-[11px] text-emerald-700 font-medium">
                      Automated templates bound
                    </div>
                  </div>
                </div>

                {/* Event Lifecycle Progress Timeline Bar */}
                <div className="bg-white p-6 rounded-2xl border border-[#E5E6F0] shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-base font-bold text-[#11193C]">Event Lifecycle Progression</h4>
                      <p className="text-xs text-[#414755]">Current active stage: Digital Judging & Score Normalization</p>
                    </div>
                    <Badge variant="blue" size="md">Phase 3 of 4</Badge>
                  </div>

                  {/* Horizontal Stage Tracker */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                    <div className="bg-[#F8F9FD] p-3 rounded-xl border border-[#E5E6F0]">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Stage 1: Intake
                      </div>
                      <div className="text-xs text-[#414755]">Registration Closed (1,420)</div>
                    </div>

                    <div className="bg-[#F8F9FD] p-3 rounded-xl border border-[#E5E6F0]">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Stage 2: Check-In
                      </div>
                      <div className="text-xs text-[#414755]">1,385 QR Scans Verified</div>
                    </div>

                    <div className="bg-[#0056C4]/5 p-3 rounded-xl border border-[#0056C4]/30">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0056C4] mb-1">
                        <span className="w-2 h-2 rounded-full bg-[#0056C4] animate-ping" /> Stage 3: Judging
                      </div>
                      <div className="text-xs text-[#11193C] font-medium">16/18 Scorecards In</div>
                    </div>

                    <div className="bg-[#F8F9FD] p-3 rounded-xl border border-[#E5E6F0] opacity-80">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#414755] mb-1">
                        <Clock className="w-3.5 h-3.5" /> Stage 4: Certify
                      </div>
                      <div className="text-xs text-[#414755]">Pending Leaderboard Lock</div>
                    </div>
                  </div>
                </div>

                {/* Split Panels: Live Activity & Track Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: Live Activity Feed */}
                  <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E5E6F0]">
                      <h4 className="text-sm font-bold text-[#11193C]">Live Event Activity Log</h4>
                      <span className="text-[11px] text-[#0056C4] font-medium">Updated 30s ago</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9FD]">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          <span className="text-[#11193C] font-medium">Judge Prof. David Vance submitted score for Team ApexAI</span>
                        </div>
                        <span className="text-[10px] text-[#414755]">1 min ago</span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9FD]">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-[#0056C4]"></span>
                          <span className="text-[#11193C] font-medium">Auto-Broadcast: "Finalists Announcement in 20 Mins" sent to 1,385 participants</span>
                        </div>
                        <span className="text-[10px] text-[#414755]">6 mins ago</span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9FD]">
                        <div className="flex items-center gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-[#8A3B91]"></span>
                          <span className="text-[#11193C] font-medium">Winner certificate signatures verified by Principal Dean</span>
                        </div>
                        <span className="text-[10px] text-[#414755]">14 mins ago</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Track Breakdown */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E5E6F0] shadow-xs space-y-3">
                    <h4 className="text-sm font-bold text-[#11193C] pb-2 border-b border-[#E5E6F0]">Track Distribution</h4>
                    <div className="space-y-2.5 text-xs">
                      <div>
                        <div className="flex justify-between text-[#414755] mb-1">
                          <span>AI & LLM Systems</span>
                          <span className="font-semibold text-[#11193C]">42% (596)</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                          <div className="h-full bg-[#0056C4]" style={{ width: '42%' }}></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[#414755] mb-1">
                          <span>Web3 & Security</span>
                          <span className="font-semibold text-[#11193C]">28% (398)</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                          <div className="h-full bg-[#4155BA]" style={{ width: '28%' }}></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[#414755] mb-1">
                          <span>CleanTech & IoT</span>
                          <span className="font-semibold text-[#11193C]">18% (255)</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                          <div className="h-full bg-[#8A3B91]" style={{ width: '18%' }}></div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[#414755] mb-1">
                          <span>Open Innovation</span>
                          <span className="font-semibold text-[#11193C]">12% (171)</span>
                        </div>
                        <div className="h-1.5 w-full bg-[#E5E6F0] rounded-full overflow-hidden">
                          <div className="h-full bg-slate-400" style={{ width: '12%' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PARTICIPANTS ROSTER */}
            {activeTab === 'participants' && (
              <div className="bg-white rounded-2xl border border-[#E5E6F0] p-5 shadow-xs space-y-4 animate-in fade-in-50 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E6F0]">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#414755]" />
                      <input
                        type="text"
                        readOnly
                        value="Search by name, college, or track..."
                        className="pl-9 pr-4 py-1.5 text-xs rounded-xl bg-[#F8F9FD] border border-[#E5E6F0] text-[#414755] w-64 focus:outline-none"
                      />
                    </div>
                    <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E6F0] text-xs font-medium text-[#414755] bg-white">
                      <Filter className="w-3.5 h-3.5" /> Filter
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#414755]">Showing <strong>5 of 1,420</strong></span>
                    <button className="px-3 py-1.5 text-xs font-medium bg-[#0056C4] text-white rounded-xl shadow-xs">
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* Responsive Mock Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E6F0] text-[#414755] font-semibold bg-[#F8F9FD]">
                        <th className="py-2.5 px-3">Participant & Team</th>
                        <th className="py-2.5 px-3">College / Institute</th>
                        <th className="py-2.5 px-3">Track</th>
                        <th className="py-2.5 px-3">Pass QR</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Avg Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E6F0]">
                      {participantsData.map((p, idx) => (
                        <tr key={idx} className="hover:bg-[#FBF8FF] transition-colors">
                          <td className="py-3 px-3">
                            <div className="font-bold text-[#11193C]">{p.name}</div>
                            <div className="text-[11px] text-[#0056C4] font-medium">{p.team}</div>
                          </td>
                          <td className="py-3 px-3 text-[#414755]">{p.college}</td>
                          <td className="py-3 px-3">
                            <span className="bg-[#F3F4FB] text-[#414755] px-2 py-0.5 rounded text-[11px] font-medium">
                              {p.track}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-[#414755] flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5 text-[#0056C4]" /> {p.qr}
                          </td>
                          <td className="py-3 px-3">
                            <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-[10px] font-semibold">
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-[#11193C]">
                            {p.score} / 100
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: JUDGING & RANKINGS */}
            {activeTab === 'judging' && (
              <div className="bg-white rounded-2xl border border-[#E5E6F0] p-5 shadow-xs space-y-5 animate-in fade-in-50 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5E6F0]">
                  <div>
                    <h4 className="text-base font-bold text-[#11193C]">Official Live Leaderboard</h4>
                    <p className="text-xs text-[#414755]">Multi-judge consensus normalized via standard deviation</p>
                  </div>
                  <Badge variant="purple" size="md">Top 4 Finalists Confirmed</Badge>
                </div>

                <div className="space-y-3">
                  {rankings.map((r) => (
                    <div
                      key={r.rank}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-[#F8F9FD] border border-[#E5E6F0] gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                          r.rank === 1 ? 'bg-amber-400 text-amber-950 shadow-xs' :
                          r.rank === 2 ? 'bg-slate-300 text-slate-800' :
                          r.rank === 3 ? 'bg-amber-700 text-white' :
                          'bg-white text-[#414755] border border-[#E5E6F0]'
                        }`}>
                          #{r.rank}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-[#11193C] flex items-center gap-2">
                            <span>{r.team}</span>
                            <span className="text-[11px] font-normal text-[#414755]">({r.lead} • {r.college})</span>
                          </div>
                          <div className="text-xs text-[#0056C4] font-medium">{r.award}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center">
                        <div className="text-right">
                          <div className="text-xs text-[#414755]">Weighted Score</div>
                          <div className="text-base font-extrabold text-[#11193C]">{r.score} pts</div>
                        </div>
                        <button className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-[#E5E6F0] text-[#0056C4] hover:bg-[#0056C4]/5">
                          View Breakdown
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: CERTIFICATE STUDIO */}
            {activeTab === 'certificates' && (
              <div className="bg-white rounded-2xl border border-[#E5E6F0] p-6 shadow-xs space-y-6 animate-in fade-in-50 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E6F0]">
                  <div>
                    <h4 className="text-base font-bold text-[#11193C]">Automated Certificate Generator</h4>
                    <p className="text-xs text-[#414755]">Personalized with dynamic coordinate tokens and tamper-proof verification</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white border border-[#E5E6F0] text-[#414755]">
                      Preview PDF
                    </button>
                    <button className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-[#8A3B91] text-white shadow-xs">
                      Dispatch 1,420 Certificates
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  {/* Left Certificate Mockup Preview */}
                  <div className="md:col-span-7 bg-[#FBF8FF] p-6 rounded-2xl border-2 border-dashed border-[#8A3B91]/40 text-center space-y-2 relative">
                    <div className="w-12 h-12 mx-auto rounded-full bg-[#8A3B91]/15 text-[#8A3B91] flex items-center justify-center mb-2">
                      <Award className="w-6 h-6" />
                    </div>
                    <div className="text-[11px] font-bold tracking-widest text-[#8A3B91] uppercase">
                      Official Certificate of Recognition
                    </div>
                    <h3 className="text-xl font-extrabold text-[#11193C]">
                      Devon Vance
                    </h3>
                    <p className="text-xs text-[#414755] max-w-sm mx-auto">
                      For exemplary achievement as <strong>Grand Champion (1st Place)</strong> in Apex Hackathon 2026, evaluated across 355 engineering teams.
                    </p>
                    <div className="pt-4 flex items-center justify-around text-[10px] text-[#414755] border-t border-[#E5E6F0] mt-4">
                      <div>
                        <div className="font-bold text-[#11193C]">Dr. K. Sharma</div>
                        <div>General Chair, Convener</div>
                      </div>
                      <div className="text-center font-mono">
                        <QrCode className="w-6 h-6 mx-auto text-[#0056C4] mb-0.5" />
                        <span>eventflow.app/verify/EF-9841</span>
                      </div>
                      <div>
                        <div className="font-bold text-[#11193C]">Prof. David Vance</div>
                        <div>Chief Judge Panel</div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Dynamic Field Mapping */}
                  <div className="md:col-span-5 space-y-3 text-xs">
                    <h5 className="font-bold text-[#11193C]">Configured Dynamic Tokens</h5>
                    <div className="space-y-2">
                      <div className="flex justify-between p-2 rounded-lg bg-[#F8F9FD] border border-[#E5E6F0]">
                        <span className="text-[#414755] font-mono">&#123;&#123; recipient_name &#125;&#125;</span>
                        <span className="font-medium text-[#0056C4]">Auto-mapped from Roster</span>
                      </div>
                      <div className="flex justify-between p-2 rounded-lg bg-[#F8F9FD] border border-[#E5E6F0]">
                        <span className="text-[#414755] font-mono">&#123;&#123; award_title &#125;&#125;</span>
                        <span className="font-medium text-[#8A3B91]">From Final Leaderboard</span>
                      </div>
                      <div className="flex justify-between p-2 rounded-lg bg-[#F8F9FD] border border-[#E5E6F0]">
                        <span className="text-[#414755] font-mono">&#123;&#123; verification_hash &#125;&#125;</span>
                        <span className="font-medium text-emerald-700">Cryptographically Signed</span>
                      </div>
                    </div>
                    <div className="pt-2 text-[11px] text-[#414755]">
                      ✓ High resolution 300 DPI vector PDF export <br />
                      ✓ Instant email delivery with download link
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
