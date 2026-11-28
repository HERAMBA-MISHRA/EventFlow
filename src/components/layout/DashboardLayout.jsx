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
        { name: 'Credential Registry', href: '/admin/credentials', icon: Award },
      ],
    },
    organizer: {
      roleBadge: 'Event Organizer',
      badgeVariant: 'primary',
      accentColor: 'text-brand-accent',
      activeBg: 'bg-[#E64B24]/10 text-brand-accent font-semibold',
      navItems: [
        { name: 'Organizer Hub', href: '/organizer', icon: LayoutDashboard },
        { name: 'Create New Event', href: '/events/create', icon: Calendar },
      ],
    },
    participant: {
      roleBadge: 'Event Participant',
      badgeVariant: 'neutral',
      accentColor: 'text-brand-text',
      activeBg: 'bg-[#091B39]/10 text-brand-text font-semibold',
      navItems: [
        { name: 'Participant Hub', href: '/participant', icon: LayoutDashboard },
        { name: 'My Events', href: '/participant#registrations', icon: Calendar },
        { name: 'My Results', href: '/participant#results', icon: Layers },
        { name: 'My Certificates', href: '/participant#certificates', icon: Award },
      ],
    },
  };

  const currentRoleConfig = roleConfig[role] || roleConfig.organizer;

  const isActive = (href) => {
    if (href.includes('?')) {
      return `${location.pathname}${location.search}` === href;
    }
    if (href.includes('#')) return location.pathname + location.hash === href;
    return location.pathname === href && !location.search && !location.hash;
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U';

  return (
    <div className="min-h-screen bg-brand-bg flex text-brand-text selection:bg-[#E64B24]/10 selection:text-brand-text">
      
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
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-brand-surface border-r border-brand-border flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
        aria-label="Dashboard Sidebar"
      >
        {/* Brand Header */}
        <div className="h-18 px-6 border-b border-brand-border flex items-center justify-between">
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
            className="md:hidden p-2 rounded-xl text-brand-muted hover:bg-brand-bg focus:outline-none"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Workspace Role Indicator */}
        <div className="px-6 py-4 border-b border-brand-border bg-brand-bg/60">
          <div className="flex items-center justify-between">
            <span className="text-[0.6875rem] font-bold text-brand-muted uppercase tracking-wider">
              Portal Mode
            </span>
            <Badge variant="primary" size="sm" className="capitalize text-[0.625rem] py-0.5">
              {role}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-brand-text mt-1">
            {currentRoleConfig.roleBadge}
          </p>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
          <p className="px-3 pb-2 text-[0.625rem] font-bold text-brand-muted/70 uppercase tracking-wider">
            Main Navigation
          </p>

          {[...currentRoleConfig.navItems, { name: 'Account Settings', href: '/settings', icon: Settings }].map((item) => {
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
                    : 'text-brand-muted hover:text-brand-text hover:bg-brand-bg'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      active ? currentRoleConfig.accentColor : 'text-brand-muted group-hover:text-brand-text'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>

                {item.badge && (
                  <span className="text-[0.625rem] font-medium bg-brand-border/70 text-brand-muted px-2 py-0.5 rounded-md">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* User Account & Logout Footer */}
        <div className="p-4 border-t border-brand-border bg-brand-surface">
          <div className="p-3 rounded-2xl bg-brand-bg border border-brand-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#091B39] text-white flex items-center justify-center font-bold text-xs shrink-0 select-none">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-brand-text truncate">
                  {user?.name || 'Account'}
                </p>
                <p className="text-[0.6875rem] text-brand-muted truncate font-mono">
                  {user?.email || 'authenticated'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="p-1.5 rounded-lg text-brand-muted hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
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
        <header className="h-18 sticky top-0 z-30 bg-brand-surface/80 backdrop-blur-md border-b border-brand-border px-6 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-brand-text hover:bg-brand-bg border border-brand-border"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-base sm:text-lg font-bold text-brand-text tracking-tight">
                {title || 'Command Dashboard'}
              </h1>
              {subtitle && (
                <p className="text-xs text-brand-muted hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-brand-muted font-medium bg-brand-bg px-3 py-1.5 rounded-full border border-brand-border">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="capitalize">{user?.role || 'Authenticated'}</span>
            </span>

            <Button
              variant="outline"
              size="sm"
              icon={LogOut}
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="border-brand-border text-xs text-brand-text hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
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
