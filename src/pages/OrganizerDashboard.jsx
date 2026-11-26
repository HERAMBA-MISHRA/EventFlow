import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Users,
  Plus,
  FolderKanban,
  FileCheck2,
  Award,
  AlertCircle,
  Clock,
  MapPin,
  ChevronRight,
  ShieldAlert,
  Loader2,
  Layers,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { eventsApi } from '../api/events';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

/**
 * Organizer Dashboard — /organizer
 * Strictly displays authentic organizer workspace state connected to persistent MongoDB events.
 * Enforces authentic quota telemetry (max 5 events) and genuine empty states.
 */
export function OrganizerDashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [quota, setQuota] = useState({ used: 0, max: 5, remaining: 5 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await eventsApi.getEvents();
      if (data.success) {
        setEvents(data.events || []);
        if (data.quota) {
          setQuota(data.quota);
        }
      }
    } catch (err) {
      console.error('Failed to load events:', err);
      setError(err.message || 'Unable to load workspace events. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Compute live metrics from actual event data
  const activeEventsCount = events.filter((e) => e.status === 'draft' || e.status === 'published').length;
  const totalRegistrations = events.reduce((acc, curr) => acc + (curr.registrationCount || 0), 0);
  const totalFormFields = events.reduce((acc, curr) => acc + (curr.formSchema?.length || 0), 0);
  const completedEventsCount = events.filter((e) => e.status === 'completed').length;

  const realStats = [
    {
      title: 'Active Events',
      value: String(activeEventsCount),
      sub: activeEventsCount === 0 ? 'No active events created yet' : `${activeEventsCount} draft/published event(s)`,
      icon: Calendar,
    },
    {
      title: 'Total Registrations',
      value: String(totalRegistrations),
      sub: totalRegistrations === 0 ? 'Awaiting event registrations' : `${totalRegistrations} registered attendees`,
      icon: Users,
    },
    {
      title: 'Configured Fields',
      value: String(totalFormFields),
      sub: totalFormFields === 0 ? '0 form questions configured' : `${totalFormFields} form questions across events`,
      icon: FileCheck2,
    },
    {
      title: 'Completed Events',
      value: String(completedEventsCount),
      sub: completedEventsCount === 0 ? 'Issued upon event completion' : `${completedEventsCount} concluded lifecycle(s)`,
      icon: Award,
    },
  ];

  const isAtLimit = quota.used >= quota.max;

  // Filter events by search term and status
  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      !searchTerm ||
      ev.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.type?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || ev.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <DashboardLayout
      title="Organizer Workspace"
      subtitle="Orchestrate event lifecycles, configure registration forms, and manage judging."
    >
      <div className="space-y-8">
        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-rose-800 text-sm">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={loadEvents}
              className="px-3 py-1 bg-white border border-rose-300 rounded-lg text-xs font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Welcome & Quota Banner */}
        <div className="p-8 sm:p-10 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="relative z-10 max-w-xl space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="orange" size="sm">
                Organizer Workspace
              </Badge>
              <Badge
                variant={isAtLimit ? 'rust' : 'gold'}
                size="sm"
                className="font-mono text-xs font-bold"
              >
                Quota: {quota.used} / {quota.max} events used
              </Badge>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#091B39] tracking-tight">
              Welcome, {user?.name || 'Organizer'}!
            </h2>

            <p className="text-sm text-[#414755] leading-relaxed">
              Your organizer workspace is active. Manage up to 5 concurrent event lifecycles, customize attendee registration forms, and evaluate team submissions with live judging rubrics.
            </p>

            {/* Quota Progress Bar */}
            <div className="pt-2 max-w-md">
              <div className="flex items-center justify-between text-xs text-[#414755] mb-1 font-semibold">
                <span>Account Event Allocation</span>
                <span className={isAtLimit ? 'text-[#C33E25] font-bold' : 'text-[#091B39]'}>
                  {quota.remaining} slot{quota.remaining === 1 ? '' : 's'} remaining
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    isAtLimit ? 'bg-[#C33E25]' : 'bg-[#E64B24]'
                  }`}
                  style={{ width: `${Math.min(100, (quota.used / quota.max) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="relative z-10 shrink-0 flex flex-col items-stretch sm:items-end gap-2">
            <Button
              variant="primary"
              size="lg"
              icon={Plus}
              to={isAtLimit ? undefined : '/events/create'}
              disabled={isAtLimit}
              className={`shadow-lg ${
                isAtLimit
                  ? 'opacity-60 cursor-not-allowed bg-slate-300 text-slate-600 shadow-none'
                  : 'shadow-[#E64B24]/20'
              }`}
            >
              Create New Event
            </Button>
            {isAtLimit && (
              <span className="text-xs text-[#C33E25] font-semibold flex items-center gap-1.5 mt-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                Quota full (5/5). Delete an event to create a new one.
              </span>
            )}
          </div>

          <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-[#E64B24]/10 via-[#A30D3B]/5 to-transparent pointer-events-none" />
        </div>

        {/* Real Statistics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {realStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.title}
                className="p-6 bg-white rounded-2xl border border-[#EBE6E2] shadow-xs space-y-2 hover:border-[#DDD7D1] transition-all"
              >
                <div className="flex items-center justify-between text-[#414755]">
                  <span className="text-xs font-bold uppercase tracking-wider">{stat.title}</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#E64B24]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-extrabold text-[#091B39] font-mono tracking-tight">
                  {loading ? '—' : stat.value}
                </div>
                <p className="text-xs text-[#414755]">{stat.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Real Events Management Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-[#091B39] flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-[#E64B24]" />
                Managed Events ({events.length} / {quota.max})
              </h3>
              <p className="text-xs text-[#414755]">
                Select an event to configure forms, inspect participant submissions, or manage evaluations.
              </p>
            </div>
            {!isAtLimit && events.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                to="/events/create"
                icon={Plus}
                className="text-xs"
              >
                New Event
              </Button>
            )}
          </div>

          {/* Search and Status Filter */}
          {events.length > 0 && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#414755]" />
                <input
                  type="text"
                  aria-label="Search events"
                  placeholder="Search by title, type or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-sm text-[#091B39] placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all"
                />
              </div>
              <select
                aria-label="Filter events by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-sm text-[#091B39] focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          {loading ? (
            <div className="p-16 bg-white rounded-3xl border border-[#EBE6E2] flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#E64B24] animate-spin" />
              <p className="text-sm font-medium text-[#414755]">Loading organizer workspace events...</p>
            </div>
          ) : error ? null : events.length === 0 ? (
            /* Genuine Empty State */
            <div className="p-12 sm:p-16 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#E64B24] shadow-xs">
                <Calendar className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h4 className="text-xl font-bold text-[#091B39]">No Events Created Yet</h4>
                <p className="text-sm text-[#414755] leading-relaxed">
                  Your workspace is ready. You have {quota.remaining} of {quota.max} available event slots. Launch your first hackathon, coding contest, or workshop to begin collecting registrations.
                </p>
              </div>
              <div className="pt-2">
                <Button
                  variant="primary"
                  size="md"
                  to="/events/create"
                  icon={Plus}
                  className="shadow-md shadow-[#E64B24]/20"
                >
                  Create Your First Event
                </Button>
              </div>
            </div>
          ) : filteredEvents.length === 0 ? (
            /* No results for current filters */
            <div className="p-12 bg-white rounded-3xl border border-[#EBE6E2] shadow-xs text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#414755]">
                <Search className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-2">
                <h4 className="text-lg font-bold text-[#091B39]">No Matching Events</h4>
                <p className="text-sm text-[#414755] leading-relaxed">
                  No events match your current search or filter. Try adjusting your criteria.
                </p>
              </div>
              <button
                onClick={() => { setSearchTerm(''); setStatusFilter(''); }}
                className="px-4 py-2 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs font-bold text-[#091B39] hover:border-[#E64B24]/30 hover:text-[#E64B24] transition-all cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            /* Real Event Cards Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => {
                const startDateFormatted = new Date(event.startDate).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const endDateFormatted = new Date(event.endDate).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                const statusVariants = {
                  draft: { variant: 'gray', label: 'Draft' },
                  published: { variant: 'success', label: 'Published' },
                  completed: { variant: 'burgundy', label: 'Completed' },
                  cancelled: { variant: 'rust', label: 'Cancelled' },
                };
                const statusMeta = statusVariants[event.status] || statusVariants.draft;

                return (
                  <div
                    key={event._id}
                    className="bg-white rounded-3xl border border-[#EBE6E2] p-6 shadow-xs hover:shadow-md hover:border-[#DDD7D1] transition-all flex flex-col justify-between space-y-5 group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={statusMeta.variant} size="sm" dot={event.status === 'published'}>
                          {statusMeta.label}
                        </Badge>
                        <Badge variant="navy" size="sm">
                          {event.type}
                        </Badge>
                      </div>

                      <h4 className="text-lg font-bold text-[#091B39] group-hover:text-[#E64B24] transition-colors line-clamp-1">
                        {event.title}
                      </h4>

                      <p className="text-xs text-[#414755] line-clamp-2 leading-relaxed">
                        {event.description}
                      </p>

                      <div className="space-y-1.5 pt-2 border-t border-[#FCFAF8] text-xs text-[#414755]">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#E64B24] shrink-0" />
                          <span>
                            {startDateFormatted} — {endDateFormatted}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#E64B24] shrink-0" />
                          <span className="capitalize truncate">
                            {event.locationType}: {event.venueOrLink}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#E64B24] shrink-0" />
                          <span>
                            {event.registrationCount || 0} / {event.capacity} registered
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link
                        to={`/events/${event._id}`}
                        className="w-full py-2.5 px-4 bg-[#FCFAF8] hover:bg-[#E64B24]/10 border border-[#EBE6E2] hover:border-[#E64B24]/30 rounded-xl text-xs font-bold text-[#091B39] hover:text-[#E64B24] flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>Open Workspace</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default OrganizerDashboard;
