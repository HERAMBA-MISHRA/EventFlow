import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Settings,
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Trash2,
  Plus,
  FileCheck2,
  Award,
  Share2,
  Copy,
  Layers,
  Sparkles,
  Eye,
  Sliders,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function EventWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Mutation / action states
  const [saving, setSaving] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Form builder state
  const [formFields, setFormFields] = useState([]);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState('text');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  // Rubrics state
  const [rubricCriteria, setRubricCriteria] = useState([]);
  const [newCritName, setNewCritName] = useState('');
  const [newCritMaxScore, setNewCritMaxScore] = useState(25);
  const [newCritDesc, setNewCritDesc] = useState('');

  // Settings update state
  const [settingsData, setSettingsData] = useState({
    title: '',
    description: '',
    venueOrLink: '',
    capacity: 100,
  });

  const loadEvent = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await eventsApi.getEventById(id);
      if (res.success && res.event) {
        setEvent(res.event);
        setFormFields(res.event.formSchema || []);
        setRubricCriteria(res.event.rubric || []);
        setSettingsData({
          title: res.event.title || '',
          description: res.event.description || '',
          venueOrLink: res.event.venueOrLink || '',
          capacity: res.event.capacity || 100,
        });
      }
    } catch (err) {
      console.error('Failed to load event workspace:', err);
      setError(err.message || 'Unable to load event workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    try {
      setSaving(true);
      setActionSuccess(null);
      const res = await eventsApi.updateEvent(id, { status: newStatus });
      if (res.success && res.event) {
        setEvent(res.event);
        setActionSuccess(`Event status successfully updated to ${newStatus}.`);
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFormSchema = async () => {
    try {
      setSaving(true);
      setActionSuccess(null);
      const res = await eventsApi.updateEvent(id, { formSchema: formFields });
      if (res.success && res.event) {
        setEvent(res.event);
        setActionSuccess('Registration form schema saved successfully.');
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      alert(`Failed to save registration form: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomField = () => {
    if (!newFieldLabel.trim()) return;
    const newField = {
      id: `field_${Date.now()}`,
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
      fixed: false,
    };
    setFormFields([...formFields, newField]);
    setNewFieldLabel('');
    setNewFieldRequired(false);
  };

  const handleRemoveField = (fieldId) => {
    setFormFields(formFields.filter((f) => f.id !== fieldId));
  };

  const handleSaveRubrics = async () => {
    try {
      setSaving(true);
      setActionSuccess(null);
      const res = await eventsApi.updateEvent(id, { rubric: rubricCriteria });
      if (res.success && res.event) {
        setEvent(res.event);
        setActionSuccess('Evaluation rubric criteria saved successfully.');
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      alert(`Failed to save rubrics: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRubricCriterion = () => {
    if (!newCritName.trim()) return;
    const crit = {
      name: newCritName.trim(),
      description: newCritDesc.trim() || undefined,
      maxScore: parseInt(newCritMaxScore, 10) || 10,
    };
    setRubricCriteria([...rubricCriteria, crit]);
    setNewCritName('');
    setNewCritDesc('');
    setNewCritMaxScore(25);
  };

  const handleRemoveRubricCriterion = (index) => {
    setRubricCriteria(rubricCriteria.filter((_, idx) => idx !== index));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setActionSuccess(null);
      const res = await eventsApi.updateEvent(id, {
        title: settingsData.title.trim(),
        description: settingsData.description.trim(),
        venueOrLink: settingsData.venueOrLink.trim(),
        capacity: parseInt(settingsData.capacity, 10),
      });
      if (res.success && res.event) {
        setEvent(res.event);
        setActionSuccess('Event general settings saved successfully.');
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      alert(`Failed to save settings: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (deleteConfirmation !== 'DELETE') return;
    try {
      setIsDeleting(true);
      const res = await eventsApi.deleteEvent(id);
      if (res.success) {
        navigate('/organizer', {
          state: { message: 'Event permanently deleted and 1 quota slot released.' },
        });
      }
    } catch (err) {
      alert(`Failed to delete event: ${err.message}`);
      setIsDeleting(false);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/register/${event.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  if (loading) {
    return (
      <DashboardLayout title="Event Workspace" subtitle="Loading event lifecycle state...">
        <div className="p-20 bg-white rounded-3xl border border-[#EBE6E2] flex flex-col items-center justify-center text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#E64B24] animate-spin" />
          <p className="text-sm font-semibold text-[#414755]">Loading event workspace details...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !event) {
    return (
      <DashboardLayout title="Event Not Found" subtitle="Workspace unavailable">
        <div className="p-12 bg-white rounded-3xl border border-[#EBE6E2] text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-xl font-bold text-[#091B39]">Unable to Access Event</h3>
            <p className="text-sm text-[#414755]">{error || 'Event could not be found or access is unauthorized.'}</p>
          </div>
          <Button variant="secondary" size="md" to="/organizer" icon={ArrowLeft} iconPosition="left">
            Return to Hub
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const startDateFormatted = new Date(event.startDate).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const endDateFormatted = new Date(event.endDate).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const deadlineFormatted = new Date(event.registrationDeadline).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Calendar },
    { id: 'forms', label: 'Registration Form', icon: Layers },
    { id: 'participants', label: 'Participants', icon: Users, badge: event.registrationCount || 0 },
    { id: 'judging', label: 'Judging & Rubrics', icon: FileCheck2 },
    { id: 'results', label: 'Results & Ranks', icon: Sparkles },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'settings', label: 'Settings & Danger', icon: Settings },
  ];

  return (
    <DashboardLayout
      title={event.title}
      subtitle={`Lifecycle status: ${event.status.toUpperCase()} • Type: ${event.type}`}
    >
      <div className="space-y-6">
        {/* Navigation Breadcrumb & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-[#414755]">
            <Link
              to="/organizer"
              className="flex items-center gap-1 hover:text-[#E64B24] transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Organizer Hub</span>
            </Link>
            <span>/</span>
            <span className="text-[#091B39] font-bold truncate max-w-xs">{event.title}</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Status switcher */}
            {event.status === 'draft' && (
              <Button
                variant="primary"
                size="sm"
                disabled={saving}
                onClick={() => handleStatusChange('published')}
                icon={CheckCircle2}
              >
                Publish Event
              </Button>
            )}
            {event.status === 'published' && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleStatusChange('draft')}
                >
                  Revert to Draft
                </Button>
                <Button
                  variant="burgundy"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleStatusChange('completed')}
                  icon={Award}
                >
                  Conclude & Complete
                </Button>
              </>
            )}
            {event.status === 'completed' && (
              <Badge variant="burgundy" size="md">
                Event Concluded
              </Badge>
            )}

            {/* Share Public Link */}
            <button
              onClick={handleCopyLink}
              className="p-2.5 bg-white border border-[#EBE6E2] hover:border-[#DDD7D1] rounded-xl text-xs font-semibold text-[#091B39] hover:text-[#E64B24] flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              title="Copy public registration link"
            >
              {copiedLink ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Share URL</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Success Alert Banner */}
        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm animate-in fade-in-50 duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{actionSuccess}</span>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="border-b border-[#EBE6E2] flex items-center gap-2 overflow-x-auto pb-px">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs font-bold rounded-t-xl flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#E64B24] text-[#E64B24] bg-white'
                    : 'border-transparent text-[#414755] hover:text-[#091B39] hover:bg-[#FCFAF8]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="px-1.5 py-0.2 bg-[#091B39]/5 text-[#091B39] rounded-full text-[10px] font-mono">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="orange" size="sm">
                    {event.type}
                  </Badge>
                  <Badge
                    variant={event.status === 'published' ? 'success' : 'gray'}
                    size="sm"
                    dot={event.status === 'published'}
                  >
                    {event.status.toUpperCase()}
                  </Badge>
                </div>

                <h3 className="text-2xl font-bold text-[#091B39]">{event.title}</h3>
                <p className="text-sm text-[#414755] leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>

                <div className="pt-4 border-t border-[#FCFAF8] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#414755]">
                  <div>
                    <span className="font-bold text-[#091B39] block mb-1">Location Details</span>
                    <p className="capitalize">
                      {event.locationType}: {event.venueOrLink}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[#091B39] block mb-1">Public Slug</span>
                    <p className="font-mono text-slate-500">/register/{event.slug}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Stats & Milestones */}
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-[#EBE6E2] p-6 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-[#091B39] uppercase tracking-wider">
                  Registration Capacity
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#414755]">Slots Filled</span>
                    <span className="text-[#091B39] font-mono">
                      {event.registrationCount || 0} / {event.capacity}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#FCFAF8] border border-[#EBE6E2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E64B24] rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          ((event.registrationCount || 0) / (event.capacity || 100)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#EBE6E2] p-6 shadow-xs space-y-3">
                <h4 className="text-xs font-bold text-[#091B39] uppercase tracking-wider">
                  Timeline Milestones
                </h4>
                <div className="space-y-3 text-xs text-[#414755]">
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#E64B24] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#091B39] block">Registration Deadline</span>
                      <span>{deadlineFormatted}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-[#E64B24] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#091B39] block">Event Starts</span>
                      <span>{startDateFormatted}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-[#E64B24] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#091B39] block">Event Concludes</span>
                      <span>{endDateFormatted}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Registration Form Builder */}
        {activeTab === 'forms' && (
          <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs space-y-8">
            <div className="border-b border-[#EBE6E2] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#091B39]">Custom Registration Form Schema</h3>
                <p className="text-xs text-[#414755] mt-1">
                  Tailor the questions required from participants when they register for this event.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveFormSchema}
                disabled={saving}
                icon={CheckCircle2}
              >
                {saving ? 'Saving...' : 'Save Form Schema'}
              </Button>
            </div>

            {/* Configured Fields List */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-[#091B39] uppercase tracking-wider block">
                Form Fields ({formFields.length})
              </span>

              {formFields.map((field) => (
                <div
                  key={field.id}
                  className="p-4 bg-[#FCFAF8] border border-[#EBE6E2] rounded-2xl flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white border border-[#EBE6E2] flex items-center justify-center text-xs font-bold text-[#091B39] font-mono">
                      {field.type.slice(0, 3).toUpperCase()}
                    </div>
                    <div>
                      <span className="text-sm font-bold text-[#091B39]">{field.label}</span>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-[#414755]">
                        <span className="capitalize">{field.type}</span>
                        <span>•</span>
                        <span>{field.required ? 'Mandatory' : 'Optional'}</span>
                        {field.fixed && (
                          <>
                            <span>•</span>
                            <span className="text-[#E64B24] font-semibold">Fixed Core Field</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {!field.fixed && (
                    <button
                      onClick={() => handleRemoveField(field.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Remove field"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Add Custom Question */}
            <div className="p-6 bg-white border border-[#EBE6E2] rounded-2xl space-y-4">
              <h4 className="text-xs font-bold text-[#091B39] uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#E64B24]" />
                Add Custom Field
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="Field label (e.g. GitHub Profile, T-Shirt Size, Dietary Preference)"
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>

                <div>
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24] cursor-pointer"
                  >
                    <option value="text">Single-line Text</option>
                    <option value="textarea">Multi-line Paragraph</option>
                    <option value="number">Number</option>
                    <option value="tel">Phone / Tel</option>
                    <option value="select">Dropdown Choice</option>
                    <option value="checkbox">Checkbox Confirmation</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#414755] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newFieldRequired}
                    onChange={(e) => setNewFieldRequired(e.target.checked)}
                    className="w-4 h-4 rounded text-[#E64B24] focus:ring-[#E64B24]"
                  />
                  <span>Mark this question as mandatory</span>
                </label>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAddCustomField}
                  disabled={!newFieldLabel.trim()}
                  icon={Plus}
                >
                  Insert Field
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Participants */}
        {activeTab === 'participants' && (
          <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EBE6E2] pb-6">
              <div>
                <h3 className="text-xl font-bold text-[#091B39]">Attendee Registrations</h3>
                <p className="text-xs text-[#414755] mt-1">
                  Real-time list of registered participants and their custom registration responses.
                </p>
              </div>

              <Badge variant="navy" size="md">
                {event.registrationCount || 0} Registered
              </Badge>
            </div>

            {/* Authentic Zero State */}
            <div className="p-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#E64B24]">
                <Users className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h4 className="text-base font-bold text-[#091B39]">No Attendees Registered Yet</h4>
                <p className="text-xs text-[#414755] leading-relaxed">
                  When participants register via your public event registration page, their submitted information, team details, and timestamps will populate this roster in real time.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Judging & Rubrics */}
        {activeTab === 'judging' && (
          <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs space-y-8">
            <div className="border-b border-[#EBE6E2] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#091B39]">Digital Evaluation Rubrics</h3>
                <p className="text-xs text-[#414755] mt-1">
                  Define weighted scoring criteria for judges to evaluate candidate submissions.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveRubrics}
                disabled={saving}
                icon={CheckCircle2}
              >
                {saving ? 'Saving...' : 'Save Rubric'}
              </Button>
            </div>

            {/* Criteria List */}
            <div className="space-y-3">
              {rubricCriteria.map((crit, index) => (
                <div
                  key={index}
                  className="p-4 bg-[#FCFAF8] border border-[#EBE6E2] rounded-2xl flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-sm font-bold text-[#091B39]">{crit.name}</span>
                    {crit.description && (
                      <p className="text-xs text-[#414755] mt-0.5">{crit.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="orange" size="sm" className="font-mono">
                      Max: {crit.maxScore} pts
                    </Badge>
                    <button
                      onClick={() => handleRemoveRubricCriterion(index)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Remove criterion"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Criterion */}
            <div className="p-6 bg-white border border-[#EBE6E2] rounded-2xl space-y-4">
              <h4 className="text-xs font-bold text-[#091B39] uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#E64B24]" />
                Add Scoring Criterion
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={newCritName}
                    onChange={(e) => setNewCritName(e.target.value)}
                    placeholder="Criterion name (e.g. Code Architecture, UI/UX, Scalability)"
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newCritDesc}
                    onChange={(e) => setNewCritDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>
                <div>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newCritMaxScore}
                    onChange={(e) => setNewCritMaxScore(e.target.value)}
                    placeholder="Max pts"
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleAddRubricCriterion}
                  disabled={!newCritName.trim()}
                  icon={Plus}
                >
                  Insert Criterion
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Results & Rankings */}
        {activeTab === 'results' && (
          <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#E64B24]">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-base font-bold text-[#091B39]">Leaderboard & Results Hub</h4>
              <p className="text-xs text-[#414755] leading-relaxed">
                Rankings and aggregated evaluations will appear automatically once judges finalize scores against your evaluation rubrics.
              </p>
            </div>
          </div>
        )}

        {/* Tab 6: Certificates */}
        {activeTab === 'certificates' && (
          <div className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FCFAF8] border border-[#EBE6E2] flex items-center justify-center text-[#E64B24]">
              <Award className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-base font-bold text-[#091B39]">Certificate Distribution</h4>
              <p className="text-xs text-[#414755] leading-relaxed">
                Automated certificate generation unlocks when the event lifecycle is marked as Completed.
              </p>
            </div>
          </div>
        )}

        {/* Tab 7: Settings & Danger Zone */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            {/* General Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-3xl border border-[#EBE6E2] p-8 shadow-xs space-y-6"
            >
              <div className="border-b border-[#EBE6E2] pb-4">
                <h3 className="text-lg font-bold text-[#091B39]">General Event Configuration</h3>
                <p className="text-xs text-[#414755]">Update event title, description, or capacity.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#091B39] uppercase">Event Title</label>
                  <input
                    type="text"
                    value={settingsData.title}
                    onChange={(e) => setSettingsData({ ...settingsData, title: e.target.value })}
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#091B39] uppercase">Description</label>
                  <textarea
                    rows={3}
                    value={settingsData.description}
                    onChange={(e) =>
                      setSettingsData({ ...settingsData, description: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#091B39] uppercase">
                      Venue or Meeting Link
                    </label>
                    <input
                      type="text"
                      value={settingsData.venueOrLink}
                      onChange={(e) =>
                        setSettingsData({ ...settingsData, venueOrLink: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#091B39] uppercase">
                      Max Capacity
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={settingsData.capacity}
                      onChange={(e) =>
                        setSettingsData({ ...settingsData, capacity: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-[#FCFAF8] border border-[#EBE6E2] rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-[#E64B24]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button variant="primary" size="sm" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Settings'}
                </Button>
              </div>
            </form>

            {/* Danger Zone: Permanent Event Deletion */}
            <div className="bg-rose-50/50 rounded-3xl border border-rose-200 p-8 shadow-xs space-y-6">
              <div className="flex items-center gap-3 text-rose-800">
                <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0" />
                <div>
                  <h4 className="text-base font-bold">Danger Zone: Permanent Event Deletion</h4>
                  <p className="text-xs text-rose-700 mt-0.5">
                    Deleting this event permanently removes all registration schemas, participant records, and judging scores. Exactly 1 event quota slot will be released back to your account.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-white border border-rose-200 rounded-2xl space-y-3">
                <p className="text-xs text-[#091B39] font-medium">
                  To confirm permanent deletion, type <strong className="text-rose-600 font-mono">DELETE</strong> below:
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    placeholder="Type DELETE"
                    className="px-4 py-2 border border-rose-300 rounded-xl text-xs text-[#091B39] focus:outline-none focus:border-rose-600"
                  />
                  <Button
                    variant="burgundy"
                    size="sm"
                    disabled={deleteConfirmation !== 'DELETE' || isDeleting}
                    onClick={handleDeleteEvent}
                    className="bg-rose-600 hover:bg-rose-700 border-none shadow-md shadow-rose-600/20"
                  >
                    {isDeleting ? 'Deleting Event...' : 'Permanently Delete Event'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default EventWorkspacePage;
