import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function CreateEventPage() {
  const navigate = useNavigate();

  // Helper for datetime-local default format (YYYY-MM-DDTHH:MM)
  const formatDateTimeLocal = (date) => {
    const pad = (num) => String(num).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}`;
  };

  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextWeekEnd = new Date(nextWeek.getTime() + 2 * 24 * 60 * 60 * 1000);
  const deadlineDefault = new Date(nextWeek.getTime() - 24 * 60 * 60 * 1000);

  const [formData, setFormData] = useState({
    title: '',
    type: 'Hackathon',
    description: '',
    locationType: 'in-person',
    venueOrLink: '',
    capacity: 100,
    startDate: formatDateTimeLocal(nextWeek),
    endDate: formatDateTimeLocal(nextWeekEnd),
    registrationDeadline: formatDateTimeLocal(deadlineDefault),
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [quota, setQuota] = useState(null);
  const [quotaError, setQuotaError] = useState(false);
  const [quotaRequest, setQuotaRequest] = useState(0);

  useEffect(() => {
    let ignore = false;
    eventsApi.getEvents()
      .then(({ quota }) => {
        if (!ignore) setQuota(quota);
      })
      .catch(() => {
        if (!ignore) setQuotaError(true);
      });
    return () => { ignore = true; };
  }, [quotaRequest]);

  const refreshQuota = () => {
    setQuota(null);
    setQuotaError(false);
    setQuotaRequest((request) => request + 1);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const errors = {};

    if (!formData.title || formData.title.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters long.';
    } else if (formData.title.length > 120) {
      errors.title = 'Title cannot exceed 120 characters.';
    }

    if (!formData.description || formData.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters long.';
    }

    if (!formData.venueOrLink || !formData.venueOrLink.trim()) {
      errors.venueOrLink = 'Venue or virtual link is required.';
    }

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const deadline = new Date(formData.registrationDeadline);

    if (isNaN(start.getTime())) {
      errors.startDate = 'Valid start date and time is required.';
    }

    if (isNaN(end.getTime())) {
      errors.endDate = 'Valid end date and time is required.';
    } else if (end <= start) {
      errors.endDate = 'Event end date must be after the start date.';
    }

    if (isNaN(deadline.getTime())) {
      errors.registrationDeadline = 'Valid registration deadline is required.';
    } else if (deadline > start) {
      errors.registrationDeadline = 'Registration deadline must be on or before the event start date.';
    }

    const cap = Number(formData.capacity);
    if (!Number.isInteger(cap) || cap < 1 || cap > 50000) {
      errors.capacity = 'Capacity must be a whole number between 1 and 50,000.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !quota?.remaining) return;
    setError(null);

    if (!validate()) {
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.title.trim(),
        type: formData.type,
        description: formData.description.trim(),
        locationType: formData.locationType,
        venueOrLink: formData.venueOrLink.trim(),
        capacity: Number(formData.capacity),
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
        registrationDeadline: new Date(formData.registrationDeadline).toISOString(),
      };

      const res = await eventsApi.createEvent(payload);

      if (res.success && res.event) {
        navigate(`/events/${res.event._id}`);
      }
    } catch (err) {
      console.error('Event creation failed:', err);
      if (err.code === 'EVENT_LIMIT_REACHED') {
        setError('Event quota limit reached. Delete an existing event to free one of your five slots.');
        refreshQuota();
      } else if (err.errors && Array.isArray(err.errors)) {
        const backendFieldErrors = {};
        err.errors.forEach((e) => {
          if (e.field) backendFieldErrors[e.field] = e.message;
        });
        setFieldErrors(backendFieldErrors);
        setError(err.message || 'Validation failed. Please review the highlighted fields.');
      } else {
        setError(err.message || 'Failed to create event. Please verify all details.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Create New Event"
      subtitle="Configure event lifecycle properties, registration schedule, and location."
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-brand-muted">
          <Link
            to="/organizer"
            className="flex items-center gap-1 hover:text-brand-accent transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Organizer Hub</span>
          </Link>
          <span>/</span>
          <span className="text-brand-text font-semibold">New Event</span>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to create event</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Creation Form Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-brand-surface rounded-3xl border border-brand-border p-8 sm:p-10 shadow-xs space-y-8"
        >
          {/* Header Info */}
          <div className="border-b border-brand-border pb-6">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="orange" size="sm">
                Event Setup
              </Badge>
              <Badge variant="navy" size="sm">
                {quota ? `Quota: ${quota.used} of ${quota.max} slots used` : quotaError ? 'Quota unavailable' : 'Checking quota…'}
              </Badge>
            </div>
            {quotaError && (
              <p role="alert" className="mb-2 text-sm text-rose-700">
                Could not check your event quota.{' '}
                <button type="button" className="font-semibold underline" onClick={refreshQuota}>Retry</button>
              </p>
            )}
            {quota?.remaining === 0 && (
              <p className="mb-2 text-sm text-rose-700">Delete an existing event to free a slot.</p>
            )}
            <h3 className="text-2xl font-bold text-brand-text">Event Details & Logistics</h3>
            <p className="text-sm text-brand-muted mt-1">
              Provide the core information for your event. You will be able to customize the registration form and add judging rubrics in the event workspace.
            </p>
          </div>

          {/* Form Inputs Grid */}
          <div className="space-y-6">
            {/* Title & Type */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                  Event Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. HackPulse 2026: College Innovation Hackathon"
                  maxLength={120}
                  className={`w-full px-4 py-3 bg-brand-bg border ${
                    fieldErrors.title ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                  } rounded-xl text-sm text-brand-text placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all`}
                />
                {fieldErrors.title && (
                  <p className="text-xs text-rose-600 font-medium">{fieldErrors.title}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                  Event Type <span className="text-rose-500">*</span>
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-brand-bg border border-brand-border rounded-xl text-sm text-brand-text focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all cursor-pointer"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Coding Contest">Coding Contest</option>
                  <option value="Pitching Competition">Pitching Competition</option>
                  <option value="Workshop / Session">Workshop / Session</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                Event Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe your event, themes, problem statements, expected outcomes, and eligibility..."
                className={`w-full px-4 py-3 bg-brand-bg border ${
                  fieldErrors.description ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                } rounded-xl text-sm text-brand-text placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all`}
              />
              {fieldErrors.description && (
                <p className="text-xs text-rose-600 font-medium">{fieldErrors.description}</p>
              )}
            </div>

            {/* Location & Capacity */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                  Location Mode <span className="text-rose-500">*</span>
                </label>
                <select
                  name="locationType"
                  value={formData.locationType}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-brand-bg border border-brand-border rounded-xl text-sm text-brand-text focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all cursor-pointer"
                >
                  <option value="in-person">In-Person</option>
                  <option value="virtual">Virtual</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                  Venue or Virtual Link <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="venueOrLink"
                  value={formData.venueOrLink}
                  onChange={handleChange}
                  placeholder={
                    formData.locationType === 'virtual'
                      ? 'e.g. https://meet.google.com/xyz'
                      : 'e.g. University Main Auditorium'
                  }
                  className={`w-full px-4 py-3 bg-brand-bg border ${
                    fieldErrors.venueOrLink ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                  } rounded-xl text-sm text-brand-text placeholder:text-slate-400 focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all`}
                />
                {fieldErrors.venueOrLink && (
                  <p className="text-xs text-rose-600 font-medium">{fieldErrors.venueOrLink}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-brand-text uppercase tracking-wider">
                  Max Capacity <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  name="capacity"
                  min={1}
                  max={50000}
                  value={formData.capacity}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 bg-brand-bg border ${
                    fieldErrors.capacity ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                  } rounded-xl text-sm text-brand-text focus:outline-none focus:border-[#E64B24] focus:ring-1 focus:ring-[#E64B24] transition-all`}
                />
                {fieldErrors.capacity && (
                  <p className="text-xs text-rose-600 font-medium">{fieldErrors.capacity}</p>
                )}
              </div>
            </div>

            {/* Dates: Registration Deadline, Start, End */}
            <div className="p-6 bg-brand-bg border border-brand-border rounded-2xl space-y-4">
              <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-accent" />
                Event Schedule & Milestones
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-brand-muted">
                    Registration Deadline <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    name="registrationDeadline"
                    value={formData.registrationDeadline}
                    onChange={handleChange}
                    className={`w-full px-3.5 py-2.5 bg-brand-surface border ${
                      fieldErrors.registrationDeadline
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-brand-border'
                    } rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]`}
                  />
                  {fieldErrors.registrationDeadline && (
                    <p className="text-xs text-rose-600">{fieldErrors.registrationDeadline}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-brand-muted">
                    Event Start Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    name="startDate"
                    value={formData.startDate}
                    onChange={handleChange}
                    className={`w-full px-3.5 py-2.5 bg-brand-surface border ${
                      fieldErrors.startDate ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                    } rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]`}
                  />
                  {fieldErrors.startDate && (
                    <p className="text-xs text-rose-600">{fieldErrors.startDate}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-brand-muted">
                    Event End Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleChange}
                    className={`w-full px-3.5 py-2.5 bg-brand-surface border ${
                      fieldErrors.endDate ? 'border-rose-400 bg-rose-50/30' : 'border-brand-border'
                    } rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]`}
                  />
                  {fieldErrors.endDate && (
                    <p className="text-xs text-rose-600">{fieldErrors.endDate}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="border-t border-brand-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link
              to="/organizer"
              className="text-xs font-bold text-brand-muted hover:text-brand-text transition-colors"
            >
              Cancel and discard
            </Link>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting || !quota?.remaining}
              className="shadow-lg shadow-[#E64B24]/20"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating Event Workspace...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Launch Event Workspace
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default CreateEventPage;
