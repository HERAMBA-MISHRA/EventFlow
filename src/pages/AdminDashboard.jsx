import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  Activity,
  ShieldCheck,
  Server,
  Database,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 'http://localhost:5000';

/**
 * Admin Dashboard — /admin
 * Strictly displays real platform state fetched directly from MongoDB Atlas via /api/admin/overview.
 * No fabricated metrics, no fake user counts, no manufactured activity logs.
 */
export function AdminDashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const fetchRealPlatformMetrics = async () => {
    try {
      setIsLoading(true);
      setFetchError(null);

      const res = await fetch(`${API_BASE}/api/admin/overview`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to load platform telemetry (HTTP ${res.status})`);
      }

      const data = await res.json();
      if (data.success && data.metrics) {
        setMetrics(data.metrics);
        setAuditLog(data.auditLog || []);
      }
    } catch (err) {
      console.error('Error fetching admin metrics:', err);
      setFetchError(err.message || 'Unable to connect to telemetry API');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRealPlatformMetrics();
  }, []);

  return (
    <DashboardLayout
      title="Developer & Platform Admin"
      subtitle="Live database telemetry, authenticated tenant metrics, and infrastructure security."
    >
      <div className="space-y-8">
        
        {/* Welcome Banner */}
        <div className="p-8 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="sm">
                Root Developer Console
              </Badge>
              <span className="text-xs text-[#414755] font-mono">
                Environment: {import.meta.env.MODE || 'production'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#091B39] tracking-tight">
              Welcome back, {user?.name || 'Administrator'}
            </h2>

            <p className="text-sm text-[#414755] leading-relaxed">
              All metrics below reflect actual MongoDB Atlas records. No fabricated data is displayed.
            </p>
          </div>

          <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Real Platform Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-3">
            <div className="flex items-center justify-between text-[#414755]">
              <span className="text-xs font-bold uppercase tracking-wider">
                Total Accounts
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center">
                <Users className="w-4 h-4 text-[#091B39]" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#091B39] tracking-tight">
                {isLoading ? '...' : metrics?.totalUsers ?? 0}
              </p>
              <p className="text-xs text-[#414755] mt-1 font-medium">
                Live MongoDB document count
              </p>
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-3">
            <div className="flex items-center justify-between text-[#414755]">
              <span className="text-xs font-bold uppercase tracking-wider">
                Registered Organizers
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#E64B24]" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#091B39] tracking-tight">
                {isLoading ? '...' : metrics?.totalOrganizers ?? 0}
              </p>
              <p className="text-xs text-[#414755] mt-1 font-medium">
                Verified event conveners
              </p>
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-3">
            <div className="flex items-center justify-between text-[#414755]">
              <span className="text-xs font-bold uppercase tracking-wider">
                Registered Participants
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center">
                <Users className="w-4 h-4 text-[#091B39]" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#091B39] tracking-tight">
                {isLoading ? '...' : metrics?.totalParticipants ?? 0}
              </p>
              <p className="text-xs text-[#414755] mt-1 font-medium">
                Active student accounts
              </p>
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-3">
            <div className="flex items-center justify-between text-[#414755]">
              <span className="text-xs font-bold uppercase tracking-wider">
                Platform Events
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center">
                <Calendar className="w-4 h-4 text-purple-600" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[#091B39] tracking-tight">
                {isLoading ? '...' : metrics?.totalEvents ?? 0}
              </p>
              <p className="text-xs text-[#414755] mt-1 font-medium">
                Events in MongoDB
              </p>
            </div>
          </div>
        </div>

        {/* Telemetry Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Legitimate Account Registration Log */}
          <div className="lg:col-span-2 p-6 sm:p-7 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#091B39]">
                  Recent Account Registrations
                </h3>
                <p className="text-xs text-[#414755] mt-0.5">
                  Actual accounts registered in MongoDB Atlas
                </p>
              </div>

              <button
                type="button"
                onClick={fetchRealPlatformMetrics}
                className="p-1.5 rounded-lg text-[#414755] hover:text-[#091B39] hover:bg-[#FCFAF8] transition-colors cursor-pointer"
                title="Refresh metrics"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {fetchError ? (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {fetchError}
              </div>
            ) : auditLog.length > 0 ? (
              <div className="divide-y divide-[#EBE6E2]">
                {auditLog.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#091B39] truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#414755] truncate mt-0.5 font-mono">
                        {item.email} • {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <span className="text-xs font-medium text-[#091B39] bg-[#FCFAF8] px-2.5 py-1 rounded-full border border-[#EBE6E2] shrink-0 capitalize">
                      {item.role}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#414755]">
                No registered accounts found in database.
              </div>
            )}
          </div>

          {/* Infrastructure Health */}
          <div className="p-6 sm:p-7 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#091B39]">
                Security Specifications
              </h3>

              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#091B39]">
                    <span className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-[#E64B24]" />
                      Password Hashing
                    </span>
                    <span className="text-emerald-600 font-mono">Argon2id</span>
                  </div>
                  <p className="text-[11px] text-[#414755]">
                    m=19456, t=2, p=1 OWASP standards
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#091B39]">
                    <span className="flex items-center gap-2">
                      <Database className="w-3.5 h-3.5 text-blue-600" />
                      Session Storage
                    </span>
                    <span className="text-emerald-600 font-mono">MongoStore</span>
                  </div>
                  <p className="text-[11px] text-[#414755]">
                    HttpOnly, SameSite=Lax, CSRF Double-Submit
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#091B39]">
                    <span className="flex items-center gap-2">
                      <Server className="w-3.5 h-3.5 text-purple-600" />
                      Role Immutability
                    </span>
                    <span className="text-emerald-600 font-mono">Active</span>
                  </div>
                  <p className="text-[11px] text-[#414755]">
                    Strict single-role per account schema validation
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#414755] text-center pt-2">
              CLI Provisioning: <code className="bg-[#EBE6E2]/60 px-1.5 py-0.5 rounded font-mono">npm run admin:create</code>
            </p>
          </div>

        </div>

      </div>
    </DashboardLayout>
  );
}

export default AdminDashboard;
