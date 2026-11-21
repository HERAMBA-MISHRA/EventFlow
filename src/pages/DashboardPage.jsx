import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, ShieldCheck, User, Mail, Calendar, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

/**
 * Temporary Authenticated Destination for Development Block 3.
 * Serves as the landing point post-login to verify session persistence,
 * user identity presentation, and logout flow.
 */
export function DashboardPage() {
  const { organizer, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout error:', error);
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCFAF8] flex flex-col justify-between selection:bg-[#E64B24]/10 selection:text-[#091B39]">
      {/* Top Header */}
      <header className="border-b border-[#EBE6E2] bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-18 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/brand/eventflow-logo.png"
              alt="EventFlow Logo"
              className="h-7 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#414755] font-medium bg-[#FCFAF8] px-3 py-1.5 rounded-full border border-[#EBE6E2]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Authenticated Session
            </span>

            <Button
              variant="outline"
              size="sm"
              icon={LogOut}
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="border-[#EBE6E2] text-[#091B39] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              {isLoggingOut ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-6 py-12 w-full flex-1">
        {/* Development Stage Notice Banner */}
        <div className="p-4 mb-8 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-700" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                Temporary Authenticated Destination — Block 3
              </p>
              <p className="text-xs text-[#414755] mt-0.5">
                Authentication API integration verified. Full event workspace and organizer tools will be introduced in subsequent blocks.
              </p>
            </div>
          </div>
          <Badge variant="neutral" size="sm" className="bg-amber-100/70 text-amber-900 border-amber-200">
            Session Active
          </Badge>
        </div>

        {/* Welcome Hero Card */}
        <div className="p-8 sm:p-10 bg-white rounded-3xl border border-[#EBE6E2] shadow-sm relative overflow-hidden mb-8">
          <div className="relative z-10 space-y-4 max-w-2xl">
            <Badge variant="primary" size="md">
              Organizer Verified
            </Badge>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#091B39] tracking-tight">
              Welcome back, {organizer?.name || 'Organizer'}!
            </h1>

            <p className="text-sm text-[#414755] leading-relaxed">
              Your credentials have been securely verified against MongoDB Atlas using Argon2id and server-side sessions.
              The authentication lifecycle (CSRF tokens, HttpOnly cookie exchange, and session validation) is operating cleanly.
            </p>
          </div>

          {/* Decorative ambient gradient backdrop */}
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-[#E64B24]/10 via-[#A30D3B]/5 to-transparent pointer-events-none" />
        </div>

        {/* Account Profile Summary Bento */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-5 bg-white rounded-2xl border border-[#EBE6E2] space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#414755] uppercase tracking-wider">
              <User className="w-3.5 h-3.5 text-[#E64B24]" />
              <span>Full Name</span>
            </div>
            <p className="text-sm font-semibold text-[#091B39] truncate">
              {organizer?.name || '—'}
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-[#EBE6E2] space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#414755] uppercase tracking-wider">
              <Mail className="w-3.5 h-3.5 text-[#E64B24]" />
              <span>Email Address</span>
            </div>
            <p className="text-sm font-semibold text-[#091B39] truncate">
              {organizer?.email || '—'}
            </p>
          </div>

          <div className="p-5 bg-white rounded-2xl border border-[#EBE6E2] space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#414755] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Assigned Role</span>
            </div>
            <p className="text-sm font-semibold text-[#091B39] capitalize">
              {organizer?.role || 'organizer'}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/">
            <Button variant="outline" size="md" className="border-[#EBE6E2] text-[#091B39]">
              View Landing Page
            </Button>
          </Link>

          <Button
            variant="primary"
            size="md"
            icon={LogOut}
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="shadow-md shadow-[#E64B24]/20"
          >
            {isLoggingOut ? 'Terminating Session...' : 'Log Out Securely'}
          </Button>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#EBE6E2] bg-white py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#414755]">
          <p>© {new Date().getFullYear()} EventFlow. Plan. Conduct. Evaluate. Certify.</p>
          <p className="font-mono text-[11px] text-[#414755]/70">
            Session ID: Server-managed (HttpOnly)
          </p>
        </div>
      </footer>
    </div>
  );
}

export default DashboardPage;

