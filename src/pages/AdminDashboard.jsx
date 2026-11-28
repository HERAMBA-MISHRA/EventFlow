import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  Calendar,
  Activity,
  ShieldCheck,
  Server,
  Database,
  Lock,
  RefreshCw,
  Search,
  CheckCircle2,
  Ban,
  Eye,
  AlertCircle,
  Loader2,
  X,
  Clock,
  MapPin,
  Gauge,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../api/admin';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const EVENT_STATUS_BADGES = {
  draft: { variant: 'gray', label: 'Draft' },
  published: { variant: 'success', label: 'Published' },
  completed: { variant: 'burgundy', label: 'Completed' },
  cancelled: { variant: 'rust', label: 'Cancelled' },
};

/**
 * Admin Dashboard — /admin
 * Connected to real MongoDB Atlas data via /api/admin/* endpoints.
 * Provides Platform Overview, Organizer Management (activation/suspension),
 * and Read-Only Platform Event Monitoring.
 */
export function AdminDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab');
  const activeTab = ['organizers', 'events'].includes(tab) ? tab : 'overview';

  // Overview state
  const [metrics, setMetrics] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(null);

  // Organizer Management state
  const [organizers, setOrganizers] = useState([]);
  const [orgSearch, setOrgSearch] = useState('');
  const [orgStatusFilter, setOrgStatusFilter] = useState('all');
  const [organizersLoading, setOrganizersLoading] = useState(false);
  const [organizersError, setOrganizersError] = useState(null);
  const [selectedOrganizerDetail, setSelectedOrganizerDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Status Confirmation Modal state
  const [statusModal, setStatusModal] = useState(null); // { organizer, targetStatus }
  const [suspensionReason, setSuspensionReason] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [actionBanner, setActionBanner] = useState(null);

  // Platform Events state
  const [platformEvents, setPlatformEvents] = useState([]);
  const [eventSearch, setEventSearch] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState('all');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState(null);
  const [selectedEventDetail, setSelectedEventDetail] = useState(null);

  const setTab = (tab) => {
    if (tab === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const fetchOverview = useCallback(async () => {
    try {
      setOverviewLoading(true);
      setOverviewError(null);
      const data = await adminApi.getOverview();
      if (data.success && data.metrics) {
        setMetrics(data.metrics);
        setAuditLog(data.auditLog || []);
        setRecentEvents(data.recentEvents || []);
      }
    } catch (err) {
      console.error('Error fetching admin overview:', err);
      setOverviewError(err.message || 'Unable to connect to telemetry API.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const fetchOrganizers = useCallback(async () => {
    try {
      setOrganizersLoading(true);
      setOrganizersError(null);
      const data = await adminApi.getOrganizers({
        search: orgSearch,
        status: orgStatusFilter,
      });
      if (data.success) {
        setOrganizers(data.organizers || []);
      }
    } catch (err) {
      console.error('Error fetching organizers:', err);
      setOrganizersError(err.message || 'Failed to load organizer accounts.');
    } finally {
      setOrganizersLoading(false);
    }
  }, [orgSearch, orgStatusFilter]);

  const fetchPlatformEvents = useCallback(async () => {
    try {
      setEventsLoading(true);
      setEventsError(null);
      const data = await adminApi.getEvents({
        search: eventSearch,
        status: eventStatusFilter,
        type: eventTypeFilter,
      });
      if (data.success) {
        setPlatformEvents(data.events || []);
      }
    } catch (err) {
      console.error('Error fetching platform events:', err);
      setEventsError(err.message || 'Failed to load platform events.');
    } finally {
      setEventsLoading(false);
    }
  }, [eventSearch, eventStatusFilter, eventTypeFilter]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeTab === 'organizers') {
      fetchOrganizers();
    }
  }, [activeTab, fetchOrganizers]);

  useEffect(() => {
    if (activeTab === 'events') {
      fetchPlatformEvents();
    }
  }, [activeTab, fetchPlatformEvents]);

  const handleViewOrganizerDetail = async (orgId) => {
    try {
      setDetailLoading(true);
      const data = await adminApi.getOrganizerById(orgId);
      if (data.success) {
        setSelectedOrganizerDetail({
          organizer: data.organizer,
          events: data.events || [],
        });
      }
    } catch (err) {
      setActionBanner({ type: 'error', text: err.message || 'Failed to load organizer details.' });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusModal) return;
    try {
      setStatusSubmitting(true);
      const res = await adminApi.updateOrganizerStatus(statusModal.organizer.id, {
        status: statusModal.targetStatus,
        reason: statusModal.targetStatus === 'suspended' ? suspensionReason.trim() || null : null,
      });

      if (res.success) {
        setActionBanner({ type: 'success', text: res.message });
        setStatusModal(null);
        setSuspensionReason('');
        await Promise.all([fetchOrganizers(), fetchOverview()]);
        if (
          selectedOrganizerDetail &&
          selectedOrganizerDetail.organizer.id === statusModal.organizer.id
        ) {
          setSelectedOrganizerDetail((prev) =>
            prev ? { ...prev, organizer: res.organizer } : null
          );
        }
      }
    } catch (err) {
      setActionBanner({ type: 'error', text: err.message || 'Failed to update organizer status.' });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Platform Overview', icon: Activity },
    { id: 'organizers', label: 'Organizer Management', icon: Users, count: metrics?.totalOrganizers },
    { id: 'events', label: 'Platform Events', icon: Calendar, count: metrics?.totalEvents },
  ];

  return (
    <DashboardLayout
      title="Developer & Platform Admin"
      subtitle="Live database telemetry, organizer governance, and read-only event monitoring."
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="p-8 bg-brand-surface rounded-3xl border border-brand-border shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="burgundy" size="sm">
                Root Developer Console
              </Badge>
              <span className="text-xs text-brand-muted font-mono">
                Environment: {import.meta.env.MODE || 'production'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-text tracking-tight">
              Welcome back, {user?.name || 'Administrator'}
            </h2>

            <p className="text-sm text-brand-muted leading-relaxed">
              All statistics, organizer quotas, and event records below reflect live MongoDB Atlas queries.
            </p>
          </div>

          <div className="relative z-10 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={RefreshCw}
              onClick={() => {
                fetchOverview();
                if (activeTab === 'organizers') fetchOrganizers();
                if (activeTab === 'events') fetchPlatformEvents();
              }}
            >
              Refresh Live Data
            </Button>
          </div>

          <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-sm ${
              actionBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {actionBanner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="font-medium">{actionBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Section Navigation Tabs */}
        <div className="border-b border-brand-border flex items-center gap-2 overflow-x-auto pb-px">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`px-4 py-3 text-xs font-bold rounded-t-xl flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isCurrent
                    ? 'border-[#A30D3B] text-brand-strong bg-brand-surface'
                    : 'border-transparent text-brand-muted hover:text-brand-text hover:bg-brand-bg'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="px-1.5 py-0.5 bg-[#091B39]/5 text-brand-text rounded-full text-[0.625rem] font-mono">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ================================================================ */}
        {/* TAB 1: PLATFORM OVERVIEW                                         */}
        {/* ================================================================ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {overviewError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{overviewError}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchOverview}
                  className="px-3 py-1 bg-brand-surface border border-rose-300 rounded-lg font-semibold hover:bg-rose-100 cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Real Platform Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-5 bg-brand-surface rounded-2xl border border-brand-border shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-brand-muted">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider">
                    Total Organizers
                  </span>
                  <ShieldCheck className="w-4 h-4 text-brand-accent" />
                </div>
                <p className="text-2xl font-black text-brand-text font-mono">
                  {overviewLoading ? '—' : metrics?.totalOrganizers ?? 0}
                </p>
                <p className="text-[0.6875rem] text-brand-muted">
                  {overviewLoading
                    ? 'Querying...'
                    : `${metrics?.activeOrganizers ?? 0} active · ${metrics?.suspendedOrganizers ?? 0} suspended`}
                </p>
              </div>

              <div className="p-5 bg-brand-surface rounded-2xl border border-brand-border shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-brand-muted">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider">
                    Total Events
                  </span>
                  <Calendar className="w-4 h-4 text-brand-text" />
                </div>
                <p className="text-2xl font-black text-brand-text font-mono">
                  {overviewLoading ? '—' : metrics?.totalEvents ?? 0}
                </p>
                <p className="text-[0.6875rem] text-brand-muted">
                  {overviewLoading ? 'Querying...' : `${metrics?.draftEvents ?? 0} draft · ${metrics?.cancelledEvents ?? 0} cancelled`}
                </p>
              </div>

              <div className="p-5 bg-brand-surface rounded-2xl border border-brand-border shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-brand-muted">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider">
                    Active Events
                  </span>
                  <Activity className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-black text-brand-text font-mono">
                  {overviewLoading ? '—' : metrics?.activeEvents ?? 0}
                </p>
                <p className="text-[0.6875rem] text-brand-muted">Published lifecycle status</p>
              </div>

              <div className="p-5 bg-brand-surface rounded-2xl border border-brand-border shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-brand-muted">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider">
                    Completed Events
                  </span>
                  <CheckCircle2 className="w-4 h-4 text-brand-strong" />
                </div>
                <p className="text-2xl font-black text-brand-text font-mono">
                  {overviewLoading ? '—' : metrics?.completedEvents ?? 0}
                </p>
                <p className="text-[0.6875rem] text-brand-muted">Concluded event lifecycles</p>
              </div>

              <div className="p-5 bg-brand-surface rounded-2xl border border-brand-border shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-brand-muted">
                  <span className="text-[0.6875rem] font-bold uppercase tracking-wider">
                    Organizer Quota
                  </span>
                  <Gauge className="w-4 h-4 text-[#B8710B]" />
                </div>
                <p className="text-2xl font-black text-brand-text font-mono">
                  {metrics?.eventQuotaLimit ?? 5} / org
                </p>
                <p className="text-[0.6875rem] text-brand-muted">
                  {overviewLoading
                    ? 'Querying...'
                    : `${metrics?.totalParticipants ?? 0} participant accounts`}
                </p>
              </div>
            </div>

            {/* Activity & Security Telemetry Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Event Activity */}
              <div className="lg:col-span-2 p-6 sm:p-7 bg-brand-surface rounded-3xl border border-brand-border shadow-xs space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-brand-text">Recent Event Activity</h3>
                    <p className="text-xs text-brand-muted mt-0.5">
                      Latest events created across organizer accounts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('events')}
                    className="text-xs font-bold text-brand-accent hover:underline cursor-pointer"
                  >
                    View All Events →
                  </button>
                </div>

                {overviewLoading ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-6 h-6 text-brand-accent animate-spin" />
                  </div>
                ) : recentEvents.length > 0 ? (
                  <div className="divide-y divide-brand-border">
                    {recentEvents.map((ev) => {
                      const badge = EVENT_STATUS_BADGES[ev.status] || EVENT_STATUS_BADGES.draft;
                      return (
                        <div
                          key={ev.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-brand-text truncate">
                              {ev.title}
                            </p>
                            <p className="text-xs text-brand-muted truncate mt-0.5">
                              {ev.type} • Organizer: {ev.organizer?.name || 'Unknown'} •{' '}
                              {new Date(ev.startDate).toLocaleDateString()}
                            </p>
                          </div>
                          <Badge variant={badge.variant} size="sm">
                            {badge.label}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-brand-muted bg-brand-bg rounded-2xl border border-brand-border">
                    No events have been created on the platform yet.
                  </div>
                )}
              </div>

              {/* Infrastructure Security Specs */}
              <div className="p-6 sm:p-7 bg-brand-surface rounded-3xl border border-brand-border shadow-xs space-y-5">
                <h3 className="text-base font-bold text-brand-text">Security Specifications</h3>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-brand-bg border border-brand-border space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-brand-text">
                      <span className="flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 text-brand-accent" />
                        Password Hashing
                      </span>
                      <span className="text-emerald-600 font-mono">Argon2id</span>
                    </div>
                    <p className="text-[0.6875rem] text-brand-muted">m=19456, t=2, p=1 OWASP standards</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-brand-bg border border-brand-border space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-brand-text">
                      <span className="flex items-center gap-2">
                        <Database className="w-3.5 h-3.5 text-blue-600" />
                        Session Storage
                      </span>
                      <span className="text-emerald-600 font-mono">MongoStore</span>
                    </div>
                    <p className="text-[0.6875rem] text-brand-muted">
                      HttpOnly, SameSite=Lax, CSRF Double-Submit
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-brand-bg border border-brand-border space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-brand-text">
                      <span className="flex items-center gap-2">
                        <Server className="w-3.5 h-3.5 text-purple-600" />
                        Account Governance
                      </span>
                      <span className="text-emerald-600 font-mono">Enforced</span>
                    </div>
                    <p className="text-[0.6875rem] text-brand-muted">
                      Immutable roles & real-time suspension checks
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Account Registrations */}
            <div className="p-6 sm:p-7 bg-brand-surface rounded-3xl border border-brand-border shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-brand-text">Recent Account Registrations</h3>
                  <p className="text-xs text-brand-muted mt-0.5">
                    Actual accounts registered in MongoDB Atlas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('organizers')}
                  className="text-xs font-bold text-brand-accent hover:underline cursor-pointer"
                >
                  Manage Organizers →
                </button>
              </div>

              {overviewLoading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-6 h-6 text-brand-accent animate-spin" />
                </div>
              ) : auditLog.length > 0 ? (
                <div className="divide-y divide-brand-border">
                  {auditLog.map((item) => (
                    <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-brand-text truncate">{item.name}</p>
                        <p className="text-xs text-brand-muted truncate mt-0.5 font-mono">
                          {item.email} • {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.role === 'organizer' && (
                          <Badge
                            variant={item.status === 'suspended' ? 'rust' : 'success'}
                            size="sm"
                          >
                            {item.status || 'active'}
                          </Badge>
                        )}
                        <span className="text-xs font-medium text-brand-text bg-brand-bg px-2.5 py-1 rounded-full border border-brand-border capitalize">
                          {item.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-brand-muted">
                  No registered accounts found in database.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: ORGANIZER MANAGEMENT                                      */}
        {/* ================================================================ */}
        {activeTab === 'organizers' && (
          <div className="space-y-6">
            {/* Search & Filter Controls */}
            <div className="p-5 bg-brand-surface rounded-3xl border border-brand-border shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orgSearch}
                  onChange={(e) => setOrgSearch(e.target.value)}
                  placeholder="Search organizers by name or email..."
                  className="w-full pl-10 pr-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24]"
                />
              </div>

              <div className="flex items-center gap-2">
                {['all', 'active', 'suspended'].map((statusVal) => (
                  <button
                    key={statusVal}
                    type="button"
                    onClick={() => setOrgStatusFilter(statusVal)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                      orgStatusFilter === statusVal
                        ? 'bg-[#091B39] text-white'
                        : 'bg-brand-bg text-brand-muted border border-brand-border hover:text-brand-text'
                    }`}
                  >
                    {statusVal}
                  </button>
                ))}
              </div>
            </div>

            {organizersError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800">
                <span>{organizersError}</span>
                <button
                  type="button"
                  onClick={fetchOrganizers}
                  className="px-3 py-1 bg-brand-surface border border-rose-300 rounded-lg font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Organizers List */}
            <div className="bg-brand-surface rounded-3xl border border-brand-border shadow-xs overflow-hidden">
              {organizersLoading ? (
                <div className="p-16 flex flex-col items-center justify-center space-y-3">
                  <Loader2 className="w-7 h-7 text-brand-accent animate-spin" />
                  <p className="text-xs font-medium text-brand-muted">Loading organizer accounts...</p>
                </div>
              ) : organizers.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Users className="w-8 h-8 text-brand-muted mx-auto opacity-50" />
                  <h4 className="text-sm font-bold text-brand-text">No Organizers Found</h4>
                  <p className="text-xs text-brand-muted">
                    {orgSearch || orgStatusFilter !== 'all'
                      ? 'Try adjusting your search or status filter.'
                      : 'No organizer accounts have registered yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-brand-border bg-brand-bg text-[0.6875rem] font-bold text-brand-muted uppercase tracking-wider">
                        <th className="py-3.5 px-6">Organizer</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Event Quota</th>
                        <th className="py-3.5 px-4">Joined</th>
                        <th className="py-3.5 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border text-xs">
                      {organizers.map((org) => {
                        const isSuspended = org.status === 'suspended';
                        return (
                          <tr key={org.id} className="hover:bg-brand-bg/60 transition-colors">
                            <td className="py-4 px-6">
                              <p className="font-bold text-brand-text">{org.name}</p>
                              <p className="text-brand-muted font-mono text-[0.6875rem]">{org.email}</p>
                            </td>
                            <td className="py-4 px-4">
                              <Badge
                                variant={isSuspended ? 'rust' : 'success'}
                                size="sm"
                                dot={!isSuspended}
                              >
                                {isSuspended ? 'Suspended' : 'Active'}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-brand-text">
                                  {org.eventCount} / {org.eventLimit}
                                </span>
                                <div className="w-16 h-1.5 bg-brand-bg border border-brand-border rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      org.eventCount >= org.eventLimit
                                        ? 'bg-[#C33E25]'
                                        : 'bg-[#E64B24]'
                                    }`}
                                    style={{
                                      width: `${Math.min(100, (org.eventCount / org.eventLimit) * 100)}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-brand-muted">
                              {new Date(org.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewOrganizerDetail(org.id)}
                                  className="px-3 py-1.5 rounded-xl bg-brand-bg border border-brand-border hover:border-[#091B39]/30 text-brand-text font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Details</span>
                                </button>
                                {isSuspended ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSuspensionReason('');
                                      setStatusModal({ organizer: org, targetStatus: 'active' });
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Activate</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSuspensionReason('');
                                      setStatusModal({ organizer: org, targetStatus: 'suspended' });
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>Suspend</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: PLATFORM EVENT MONITORING (READ-ONLY)                     */}
        {/* ================================================================ */}
        {activeTab === 'events' && (
          <div className="space-y-6">
            {/* Search & Filters */}
            <div className="p-5 bg-brand-surface rounded-3xl border border-brand-border shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  placeholder="Search events by title or venue..."
                  className="w-full pl-10 pr-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={eventStatusFilter}
                  onChange={(e) => setEventStatusFilter(e.target.value)}
                  className="px-3.5 py-2 bg-brand-bg border border-brand-border rounded-xl text-xs font-semibold text-brand-text focus:outline-none focus:border-[#E64B24] cursor-pointer"
                >
                  <option value="all">All Statuses</option>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <select
                  value={eventTypeFilter}
                  onChange={(e) => setEventTypeFilter(e.target.value)}
                  className="px-3.5 py-2 bg-brand-bg border border-brand-border rounded-xl text-xs font-semibold text-brand-text focus:outline-none focus:border-[#E64B24] cursor-pointer"
                >
                  <option value="all">All Event Types</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Coding Contest">Coding Contest</option>
                  <option value="Pitching Competition">Pitching Competition</option>
                  <option value="Workshop / Session">Workshop / Session</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {eventsError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800">
                <span>{eventsError}</span>
                <button
                  type="button"
                  onClick={fetchPlatformEvents}
                  className="px-3 py-1 bg-brand-surface border border-rose-300 rounded-lg font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="bg-brand-surface rounded-3xl border border-brand-border shadow-xs overflow-hidden">
              {eventsLoading ? (
                <div className="p-16 flex flex-col items-center justify-center space-y-3">
                  <Loader2 className="w-7 h-7 text-brand-accent animate-spin" />
                  <p className="text-xs font-medium text-brand-muted">Loading platform events...</p>
                </div>
              ) : platformEvents.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Calendar className="w-8 h-8 text-brand-muted mx-auto opacity-50" />
                  <h4 className="text-sm font-bold text-brand-text">No Events Found</h4>
                  <p className="text-xs text-brand-muted">
                    {eventSearch || eventStatusFilter !== 'all' || eventTypeFilter !== 'all'
                      ? 'Try adjusting your search or filter criteria.'
                      : 'No events have been created on the platform yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-brand-border bg-brand-bg text-[0.6875rem] font-bold text-brand-muted uppercase tracking-wider">
                        <th className="py-3.5 px-6">Event Name</th>
                        <th className="py-3.5 px-4">Type</th>
                        <th className="py-3.5 px-4">Organizer</th>
                        <th className="py-3.5 px-4">Event Date</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-6 text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border text-xs">
                      {platformEvents.map((ev) => {
                        const badge = EVENT_STATUS_BADGES[ev.status] || EVENT_STATUS_BADGES.draft;
                        return (
                          <tr key={ev.id} className="hover:bg-brand-bg/60 transition-colors">
                            <td className="py-4 px-6">
                              <p className="font-bold text-brand-text">{ev.title}</p>
                              <p className="text-[0.6875rem] text-brand-muted capitalize">
                                {ev.locationType}: {ev.venueOrLink}
                              </p>
                            </td>
                            <td className="py-4 px-4">
                              <Badge variant="navy" size="sm">
                                {ev.type}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              {ev.organizer ? (
                                <div>
                                  <p className="font-semibold text-brand-text">{ev.organizer.name}</p>
                                  <p className="text-[0.6875rem] text-brand-muted font-mono">
                                    {ev.organizer.email}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-brand-muted">Unknown</span>
                              )}
                            </td>
                            <td className="py-4 px-4 text-brand-muted">
                              {new Date(ev.startDate).toLocaleDateString()}
                            </td>
                            <td className="py-4 px-4">
                              <Badge variant={badge.variant} size="sm" dot={ev.status === 'published'}>
                                {badge.label}
                              </Badge>
                            </td>
                            <td className="py-4 px-6 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedEventDetail(ev)}
                                className="px-3 py-1.5 rounded-xl bg-brand-bg border border-brand-border hover:border-[#091B39]/30 text-brand-text font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* MODAL: ORGANIZER DETAILS                                           */}
      {/* ================================================================== */}
      {(selectedOrganizerDetail || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-[#091B39]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-brand-surface rounded-3xl border border-brand-border shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            {detailLoading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-7 h-7 text-brand-accent animate-spin" />
              </div>
            ) : (
              selectedOrganizerDetail && (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-brand-border pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-brand-text">
                          {selectedOrganizerDetail.organizer.name}
                        </h3>
                        <Badge
                          variant={
                            selectedOrganizerDetail.organizer.status === 'suspended'
                              ? 'rust'
                              : 'success'
                          }
                          size="sm"
                        >
                          {selectedOrganizerDetail.organizer.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-brand-muted font-mono mt-1">
                        {selectedOrganizerDetail.organizer.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrganizerDetail(null)}
                      className="p-2 rounded-xl hover:bg-brand-bg text-brand-muted cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-4 bg-brand-bg rounded-2xl border border-brand-border">
                      <span className="text-brand-muted block">Event Quota Usage</span>
                      <span className="text-lg font-extrabold text-brand-text font-mono">
                        {selectedOrganizerDetail.organizer.eventCount} /{' '}
                        {selectedOrganizerDetail.organizer.eventLimit}
                      </span>
                    </div>
                    <div className="p-4 bg-brand-bg rounded-2xl border border-brand-border">
                      <span className="text-brand-muted block">Account Created</span>
                      <span className="text-sm font-bold text-brand-text">
                        {new Date(selectedOrganizerDetail.organizer.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {selectedOrganizerDetail.organizer.status === 'suspended' && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                      <p className="font-bold">Account Suspended</p>
                      <p>
                        Reason:{' '}
                        {selectedOrganizerDetail.organizer.suspensionReason || 'No reason provided'}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider">
                      Organizer Events ({selectedOrganizerDetail.events.length})
                    </h4>
                    {selectedOrganizerDetail.events.length === 0 ? (
                      <p className="text-xs text-brand-muted p-4 bg-brand-bg rounded-2xl border border-brand-border">
                        This organizer has not created any events.
                      </p>
                    ) : (
                      <div className="divide-y divide-brand-border border border-brand-border rounded-2xl overflow-hidden">
                        {selectedOrganizerDetail.events.map((ev) => {
                          const badge = EVENT_STATUS_BADGES[ev.status] || EVENT_STATUS_BADGES.draft;
                          return (
                            <div
                              key={ev.id}
                              className="p-3.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div>
                                <p className="font-bold text-brand-text">{ev.title}</p>
                                <p className="text-brand-muted">
                                  {ev.type} • {new Date(ev.startDate).toLocaleDateString()}
                                </p>
                              </div>
                              <Badge variant={badge.variant} size="sm">
                                {badge.label}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: SUSPEND / ACTIVATE CONFIRMATION                             */}
      {/* ================================================================== */}
      {statusModal && (
        <div className="fixed inset-0 z-50 bg-[#091B39]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-brand-surface rounded-3xl border border-brand-border shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  statusModal.targetStatus === 'suspended'
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                }`}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-brand-text">
                  {statusModal.targetStatus === 'suspended'
                    ? 'Confirm Organizer Suspension'
                    : 'Confirm Account Activation'}
                </h3>
                <p className="text-xs text-brand-muted mt-1 leading-relaxed">
                  {statusModal.targetStatus === 'suspended'
                    ? `Suspending "${statusModal.organizer.name}" immediately terminates their active sessions and blocks all organizer operations.`
                    : `Reactivating "${statusModal.organizer.name}" will allow them to sign in and manage their events again.`}
                </p>
              </div>
            </div>

            {statusModal.targetStatus === 'suspended' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-brand-text">
                  Suspension Reason (optional)
                </label>
                <textarea
                  rows={3}
                  value={suspensionReason}
                  onChange={(e) => setSuspensionReason(e.target.value)}
                  maxLength={500}
                  placeholder="Provide an administrative reason for suspension..."
                  className="w-full px-3.5 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-rose-500"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStatusModal(null)}
                disabled={statusSubmitting}
              >
                Cancel
              </Button>
              <Button
                variant={statusModal.targetStatus === 'suspended' ? 'burgundy' : 'primary'}
                size="sm"
                onClick={handleConfirmStatusChange}
                disabled={statusSubmitting}
              >
                {statusSubmitting
                  ? 'Processing...'
                  : statusModal.targetStatus === 'suspended'
                  ? 'Confirm Suspend'
                  : 'Confirm Activate'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: READ-ONLY EVENT DETAIL INSPECTION                           */}
      {/* ================================================================== */}
      {selectedEventDetail && (
        <div className="fixed inset-0 z-50 bg-[#091B39]/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-brand-surface rounded-3xl border border-brand-border shadow-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-brand-border pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge variant="navy" size="sm">
                    {selectedEventDetail.type}
                  </Badge>
                  <Badge
                    variant={
                      (EVENT_STATUS_BADGES[selectedEventDetail.status] || EVENT_STATUS_BADGES.draft)
                        .variant
                    }
                    size="sm"
                  >
                    {selectedEventDetail.status}
                  </Badge>
                </div>
                <h3 className="text-xl font-bold text-brand-text">{selectedEventDetail.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventDetail(null)}
                className="p-2 rounded-xl hover:bg-brand-bg text-brand-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-brand-muted leading-relaxed whitespace-pre-line">
              {selectedEventDetail.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-brand-bg p-4 rounded-2xl border border-brand-border">
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-brand-text block">Organizer</span>
                  <span>
                    {selectedEventDetail.organizer?.name || 'Unknown'} (
                    {selectedEventDetail.organizer?.email || 'N/A'})
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-brand-text block">Location</span>
                  <span className="capitalize">
                    {selectedEventDetail.locationType}: {selectedEventDetail.venueOrLink}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-brand-text block">Schedule</span>
                  <span>
                    {new Date(selectedEventDetail.startDate).toLocaleString()} —{' '}
                    {new Date(selectedEventDetail.endDate).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Gauge className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-brand-text block">Configured Capacity</span>
                  <span>{selectedEventDetail.capacity} seats</span>
                </div>
              </div>
            </div>

            <p className="text-[0.6875rem] text-brand-muted bg-brand-bg px-3.5 py-2.5 rounded-xl border border-brand-border">
              Read-only monitoring view: Administrators cannot alter organizer event content, marks, or rankings.
            </p>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default AdminDashboard;
