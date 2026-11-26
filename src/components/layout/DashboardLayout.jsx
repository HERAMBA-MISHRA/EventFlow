import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LayoutDashboard,
  Calendar,
  Users,
  Award,
  Settings,
  LogOut,
  Shield,
  FileCheck2,
  FolderKanban,
  Activity,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

/**
 * Shared layout for Admin, Organizer, and Participant dashboards.
 * Follows a minimal, Apple-inspired visual hierarchy with clean whitespace,
 * subtle borders, role-specific navigation, and collapsible mobile drawer.
 */
export function DashboardLayout({ children, title, subtitle }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      console.error('Logout error:', err);
      setIsLoggingOut(false);
    }
  };

  const role = user?.role || 'organizer';

  // Role metadata and navigation presets
  const roleConfig = {
    admin: {
      roleBadge: 'Developer / Admin',
      badgeVariant: 'primary',
      accentColor: 'text-rose-600',
      activeBg: 'bg-rose-50 text-rose-700 font-semibold',
      navItems: [
        { name: 'Platform Overview', href: '/admin', icon: LayoutDashboard },
        { name: 'Organizer Management', href: '/admin?tab=organizers', icon: Users },
        { name: 'Platform Events', href: '/admin?tab=events', icon: Calendar, badge: 'Monitor' },
      ],
    },
    organizer: {
      roleBadge: 'Event Organizer',
      badgeVariant: 'primary',
      accentColor: 'text-[#E64B24]',
      activeBg: 'bg-[#E64B24]/10 text-[#E64B24] font-semibold',
      navItems: [
        { name: 'Organizer Hub', href: '/organizer', icon: LayoutDashboard },
        { name: 'Create New Event', href: '/events/create', icon: Calendar },
        { name: 'Workspace Settings', href: '#', icon: Settings },
      ],
    },
    participant: {
      roleBadge: 'Event Participant',
      badgeVariant: 'neutral',
      accentColor: 'text-[#091B39]',
      activeBg: 'bg-[#091B39]/10 text-[#091B39] font-semibold',
      navItems: [
        { name: 'Participant Hub', href: '/participant', icon: LayoutDashboard },
        { name: 'My Registrations', href: '#', icon: Calendar },
        { name: 'Submissions', href: '#', icon: Layers },
        { name: 'My Certificates', href: '/participant#certificates', icon: Award },
        { name: 'Profile & Preferences', href: '#', icon: Settings },
      ],
    },
  };

  const currentRoleConfig = roleConfig[role] || roleConfig.organizer;

  const isActive = (href) => {
    if (href === '#') return false;
    if (href.includes('?')) {
      return `${location.pathname}${location.search}` === href;
    }
    if (href.includes('#')) return location.pathname + location.hash === href;
    return location.pathname === href && !location.search && !location.hash;
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <div className="min-h-screen bg-[#FCFAF8] flex text-[#091B39] selection:bg-[#E64B24]/10 selection:text-[#091B39]">
      
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#091B39]/20 backdrop-blur-xs z-40 md:hidden animate-in fade-in-50 duration-200"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-[#EBE6E2] flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
        aria-label="Dashboard Sidebar"
      >
        {/* Brand Header */}
        <div className="h-18 px-6 border-b border-[#EBE6E2] flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-3 group focus:outline-none"
            title="EventFlow Home"
          >
            <img
              src="/brand/eventflow-logo.png"
              alt="EventFlow"
              className="h-7 w-auto object-contain transition-transform group-hover:scale-105 select-none"
            />
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-2 rounded-xl text-[#414755] hover:bg-[#FCFAF8] focus:outline-none"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Workspace Role Indicator */}
        <div className="px-6 py-4 border-b border-[#EBE6E2] bg-[#FCFAF8]/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#414755] uppercase tracking-wider">
              Portal Mode
            </span>
            <Badge variant="primary" size="sm" className="capitalize text-[10px] py-0.5">
              {role}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-[#091B39] mt-1">
            {currentRoleConfig.roleBadge}
          </p>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-bold text-[#414755]/70 uppercase tracking-wider">
            Main Navigation
          </p>

          {[...currentRoleConfig.navItems, { name: 'Judge Assignments', href: '/judge', icon: FileCheck2 }].map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 group ${
                  active
                    ? currentRoleConfig.activeBg
                    : 'text-[#414755] hover:text-[#091B39] hover:bg-[#FCFAF8]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      active ? currentRoleConfig.accentColor : 'text-[#414755] group-hover:text-[#091B39]'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>

                {item.badge && (
                  <span className="text-[10px] font-medium bg-[#EBE6E2]/70 text-[#414755] px-2 py-0.5 rounded-md">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* User Account & Logout Footer */}
        <div className="p-4 border-t border-[#EBE6E2] bg-white">
          <div className="p-3 rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#091B39] text-white flex items-center justify-center font-bold text-xs shrink-0 select-none">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#091B39] truncate">
                  {user?.name || 'Account'}
                </p>
                <p className="text-[11px] text-[#414755] truncate font-mono">
                  {user?.email || 'authenticated'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="p-1.5 rounded-lg text-[#414755] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main App Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-72">
        
        {/* Top Header */}
        <header className="h-18 sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-[#EBE6E2] px-6 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-[#091B39] hover:bg-[#FCFAF8] border border-[#EBE6E2]"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-base sm:text-lg font-bold text-[#091B39] tracking-tight">
                {title || 'Command Dashboard'}
              </h1>
              {subtitle && (
                <p className="text-xs text-[#414755] hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#414755] font-medium bg-[#FCFAF8] px-3 py-1.5 rounded-full border border-[#EBE6E2]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="capitalize">{user?.role || 'Authenticated'}</span>
            </span>

            <Button
              variant="outline"
              size="sm"
              icon={LogOut}
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="border-[#EBE6E2] text-xs text-[#091B39] hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              {isLoggingOut ? 'Signing out...' : 'Sign Out'}
            </Button>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

    </div>
  );
}

export default DashboardLayout;
