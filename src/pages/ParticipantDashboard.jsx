import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Calendar,
  Award,
  Compass,
  FileCheck2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { request } from '../api/auth';
import { ParticipantCertificates } from '../components/events/CertificatesWorkspace';

/**
 * Participant Dashboard — /participant
 * Strictly displays authentic participant state without fabricated registrations or fictional certificates.
 */
export function ParticipantDashboard() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const [certificates, setCertificates] = useState([]);
  const [certificateError, setCertificateError] = useState('');
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  useEffect(() => {
    request('/api/participant/certificates').then(({ certificates }) => setCertificates(certificates))
      .catch((error) => setCertificateError(error.message)).finally(() => setLoadingCertificates(false));
  }, []);
  useEffect(() => {
    if (hash === '#certificates') document.getElementById('certificates')?.scrollIntoView();
  }, [hash, loadingCertificates]);

  // Real participant metrics (0 registrations until public registration occurs)
  const realStats = [
    {
      title: 'Registered Events',
      value: '0',
      sub: 'No active event registrations',
      icon: Calendar,
    },
    {
      title: 'Verified Certificates',
      value: loadingCertificates || certificateError ? '—' : String(certificates.length),
      sub: 'Issued upon event completion',
      icon: Award,
    },
    {
      title: 'Project Submissions',
      value: '0',
      sub: 'No deliverables submitted yet',
      icon: FileCheck2,
    },
    {
      title: 'Attendance Records',
      value: '0',
      sub: 'Verified check-ins',
      icon: CheckCircle2,
    },
  ];

  return (
    <DashboardLayout
      title="Participant Portal"
      subtitle="Track your registered hackathons, submit deliverables, and view verified certificates."
    >
      <div className="space-y-8">
        
        {/* Welcome Banner */}
        <div className="p-8 sm:p-10 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="relative z-10 max-w-xl space-y-3">
            <Badge variant="neutral" size="sm">
              Participant Account
            </Badge>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#091B39] tracking-tight">
              Welcome, {user?.name || 'Participant'}!
            </h2>

            <p className="text-sm text-[#414755] leading-relaxed">
              Your participant account is ready. When you register for university events, hackathons, or conferences, your confirmed tickets and submission workspaces will appear here.
            </p>
          </div>

          <div className="relative z-10 shrink-0">
            <Button
              variant="primary"
              size="lg"
              icon={Compass}
              onClick={() => {
                alert('Public event discovery catalog will display published events once events are created and published by organizers.');
              }}
              className="shadow-lg shadow-[#E64B24]/20"
            >
              Explore Events
            </Button>
          </div>

          <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-[#091B39]/5 via-amber-500/5 to-transparent pointer-events-none" />
        </div>

        {/* Real Statistics (Zero State) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {realStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.title}
                className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-2 hover:border-[#DDD7D1] transition-all"
              >
                <div className="flex items-center justify-between text-[#414755]">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {stat.title}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#091B39]" />
                  </div>
                </div>

                <div>
                  <p className="text-2xl sm:text-3xl font-black text-[#091B39] tracking-tight">
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#414755] mt-1">
                    {stat.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* My Registrations — Authentic Empty State */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#091B39]">
                My Registrations & Upcoming Events
              </h3>
              <p className="text-xs text-[#414755]">
                Your confirmed tickets and project submission workspaces
              </p>
            </div>

            <span className="text-xs text-[#414755] font-medium">
              0 registered events
            </span>
          </div>

          {/* Genuine Empty State (No Fabricated Cards) */}
          <div className="p-12 bg-white rounded-3xl border border-[#EBE6E2] text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center mx-auto text-[#414755]">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#091B39]">No event registrations yet</h4>
              <p className="text-xs text-[#414755] max-w-sm mx-auto mt-1 leading-relaxed">
                You have not registered for any events yet. Once you register for published university competitions or workshops, your team workspaces will be accessible here.
              </p>
            </div>
          </div>
        </div>

        <ParticipantCertificates certificates={certificates} error={certificateError} loading={loadingCertificates} />

      </div>
    </DashboardLayout>
  );
}

export default ParticipantDashboard;
