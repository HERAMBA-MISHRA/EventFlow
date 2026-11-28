import React, { useState, useEffect, useCallback } from 'react';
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
  Layers,
  Sparkles,
  Sliders,
  ShieldAlert,
  Mail,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { request } from '../api/auth';
import JudgingWorkspace from '../components/events/JudgingWorkspace';
import ResultsWorkspace from '../components/events/ResultsWorkspace';
import CertificatesWorkspace from '../components/events/CertificatesWorkspace';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { RegistrationFormEditor } from '../components/events/RegistrationFormEditor';
import { RegistrationSharing } from '../components/events/RegistrationSharing';
import { ParticipantSpreadsheet } from '../components/events/ParticipantSpreadsheet';
import { EmailWorkspace } from '../components/events/EmailWorkspace';
import { mandatoryFields, registrationAvailability } from '../../shared/registrationForm.js';

function editableFields(fields) {
  const stored = fields ?? [];
  const coreIds = new Set(mandatoryFields.map(({ id }) => id));
  return [
    ...mandatoryFields.map((field) => ({ ...stored.find(({ id }) => id === field.id), ...field })),
    ...stored.filter(({ id }) => !coreIds.has(id)).map((field) => ({ ...field, fixed: false })),
  ];
}

function localDateTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function EventWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [workflow, setWorkflow] = useState(null);
  const [workflowError, setWorkflowError] = useState('');

  // Mutation / action states
  const [saving, setSaving] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Form builder state
  const [formFields, setFormFields] = useState([]);
  const [formDetails, setFormDetails] = useState({ title: '', description: '', instructions: '' });
  const [formError, setFormError] = useState(null);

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
    registrationDeadline: '',
    capacity: 100,
  });

  const updateRegistrationSummary = useCallback((registrationCount, hasRegistrations) => {
    setEvent((current) => (current ? { ...current, registrationCount, hasRegistrations } : current));
  }, []);

  const loadEvent = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await eventsApi.getEventById(id);
      if (res.success && res.event) {
        setEvent(res.event);
        setFormFields(editableFields(res.event.formSchema));
        setFormDetails({ title: '', description: '', instructions: '', ...res.event.formDetails });
        setFormError(null);
        setRubricCriteria(res.event.rubric || []);
        setSettingsData({
          title: res.event.title || '',
          description: res.event.description || '',
          venueOrLink: res.event.venueOrLink || '',
          registrationDeadline: res.event.registrationDeadline ? localDateTime(res.event.registrationDeadline) : '',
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

  useEffect(() => {
    if (activeTab !== 'overview') return;
    let active = true;
    setWorkflow(null);
    setWorkflowError('');
    request('/api/events/' + id + '/workflow')
      .then((result) => { if (active) setWorkflow(result); })
      .catch((error) => { if (active) setWorkflowError(error.message); });
    return () => { active = false; };
  }, [activeTab, id]);

  const handleStatusChange = async (newStatus) => {
    try {
      setSaving(true);
      setActionSuccess(null);
      setActionError(null);
      const res = await eventsApi.updateEvent(id, { status: newStatus });
      if (res?.success && res?.event) {
        setEvent(res.event);
        setActionSuccess(`Event status successfully updated to ${newStatus}.`);
        setTimeout(() => setActionSuccess(null), 4000);
      } else {
        throw new Error('Unexpected server response while updating event status.');
      }
    } catch (err) {
      setActionError(`Failed to update status: ${err.message || 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFormSchema = async (formPublished) => {
    try {
      setSaving(true);
      setFormError(null);
      setActionSuccess(null);
      const formSchema = formFields.map((field) => ({
        ...field,
        options: (field.options ?? []).map((option) => option.trim()).filter(Boolean),
      }));
      const res = await eventsApi.updateEvent(id, { formSchema, formDetails, formPublished });
      if (!res?.event) {
        throw new Error('Unexpected server response while saving the registration form.');
      }
      setEvent(res.event);
      setFormFields(editableFields(res.event.formSchema));
      setFormDetails({ title: '', description: '', instructions: '', ...(res.event.formDetails || {}) });
      setActionSuccess(formPublished ? 'Registration form published.' : 'Registration form draft saved.');
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err) {
      setFormError(err.message || 'Unable to save the registration form.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRubrics = async () => {
    if (rubricCriteria.some(({ weight }) => weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 100))) {
      setActionSuccess(null);
      setActionError('Enter weights from zero to 100, or leave them blank.');
      return;
    }
    try {
      setSaving(true);
      setActionSuccess(null);
      setActionError(null);
      const res = await eventsApi.updateEvent(id, { rubric: rubricCriteria });
      if (res.success && res.event) {
        setRubricCriteria(res.event.rubric);
        setEvent(res.event);
        setActionSuccess('Evaluation rubric criteria saved successfully.');
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      setActionError(err.message);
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

  function changeCriterion(index, values) {
    setRubricCriteria((criteria) => criteria.map((criterion, i) => i === index ? { ...criterion, ...values } : criterion));
  }

  function moveCriterion(index, direction) {
    setRubricCriteria((criteria) => {
      const ordered = [...criteria];
      [ordered[index], ordered[index + direction]] = [ordered[index + direction], ordered[index]];
      return ordered;
    });
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setActionSuccess(null);
      setActionError(null);
      const res = await eventsApi.updateEvent(id, {
        title: settingsData.title.trim(),
        description: settingsData.description.trim(),
        venueOrLink: settingsData.venueOrLink.trim(),
        capacity: Number(settingsData.capacity),
        ...(!event.judgingStartedAt && settingsData.registrationDeadline !== localDateTime(event.registrationDeadline)
          ? { registrationDeadline: new Date(settingsData.registrationDeadline).toISOString() } : {}),
      });
      if (res.success && res.event) {
        setEvent(res.event);
        setActionSuccess('Event general settings saved successfully.');
        setTimeout(() => setActionSuccess(null), 4000);
      }
    } catch (err) {
      setActionError(`Failed to save settings: ${err.message}`);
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
      setActionError(`Failed to delete event: ${err.message}`);
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Event Workspace" subtitle="Loading event lifecycle state...">
        <div className="p-20 bg-brand-surface rounded-3xl border border-brand-border flex flex-col items-center justify-center text-center space-y-3">
          <Loader2 className="w-8 h-8 text-brand-accent animate-spin" />
          <p className="text-sm font-semibold text-brand-muted">Loading event workspace details...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !event) {
    return (
      <DashboardLayout title="Event Not Found" subtitle="Workspace unavailable">
        <div className="p-12 bg-brand-surface rounded-3xl border border-brand-border text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-xl font-bold text-brand-text">Unable to Access Event</h3>
            <p className="text-sm text-brand-muted">{error || 'Event could not be found or access is unauthorized.'}</p>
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
    { id: 'emails', label: 'Emails', icon: Mail },
    { id: 'judging', label: 'Judging & Rubrics', icon: FileCheck2 },
    { id: 'results', label: 'Results & Rankings', icon: Sparkles },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'settings', label: 'Settings & Danger', icon: Settings },
  ];

  return (
    <DashboardLayout
      title={event.title}
      subtitle={`Lifecycle status: ${(event.status || 'draft').toUpperCase()} • Type: ${event.type}`}
    >
          <div className="space-y-6">
        {/* Navigation Breadcrumb & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-brand-muted">
            <Link
              to="/organizer"
              className="flex items-center gap-1 hover:text-brand-accent transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Organizer Hub</span>
            </Link>
            <span>/</span>
            <span className="text-brand-text font-bold truncate max-w-xs">{event.title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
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
                  disabled={saving || Boolean(event.judgingStartedAt)}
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

            {['draft', 'published'].includes(event.status) && (
              <Button variant="ghost" size="sm" disabled={saving || Boolean(event.judgingStartedAt)}
                onClick={() => {
                  if (window.confirm('Cancel this event? A cancelled event cannot be reopened.')) {
                    handleStatusChange('cancelled');
                  }
                }}>
                Cancel Event
              </Button>
            )}
            {event.judgingStartedAt && event.status === 'published' && <span className="text-xs text-brand-muted">Judging has locked draft and cancellation actions.</span>}
            {event.status === 'cancelled' && <Badge variant="burgundy" size="md">Event Cancelled</Badge>}
          </div>
        </div>

        {/* Success & Error Alert Banners */}
        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm animate-in fade-in-50 duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{actionSuccess}</span>
          </div>
        )}
        {actionError && (
          <div role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-rose-800 text-sm">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="font-semibold">{actionError}</span>
            </div>
            <button type="button" onClick={() => setActionError(null)} className="text-xs font-bold underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="border-b border-brand-border flex items-center gap-2 overflow-x-auto pb-px">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs font-bold rounded-t-xl flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#E64B24] text-brand-accent bg-brand-surface'
                    : 'border-transparent text-brand-muted hover:text-brand-text hover:bg-brand-bg'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="px-1.5 py-0.2 bg-[#091B39]/5 text-brand-text rounded-full text-[0.625rem] font-mono">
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
              <div className="bg-brand-surface rounded-3xl border border-brand-border p-8 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="orange" size="sm">
                    {event.type}
                  </Badge>
                  <Badge
                    variant={event.status === 'published' ? 'success' : 'gray'}
                    size="sm"
                    dot={event.status === 'published'}
                  >
                    {event.status === 'published' ? 'PUBLISHED' : (event.status || 'draft').toUpperCase()}
                  </Badge>
                </div>

                <h3 className="text-2xl font-bold text-brand-text">{event.title}</h3>
                <p className="text-sm text-brand-muted leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>

                <div className="pt-4 border-t border-[#FCFAF8] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-brand-muted">
                  <div>
                    <span className="font-bold text-brand-text block mb-1">Location Details</span>
                    <p className="capitalize">
                      {event.locationType}: {event.venueOrLink}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-brand-text block mb-1">Registration Form</span>
                    <p>{event.formPublished ? 'Published' : 'Draft'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Stats & Milestones */}
            <div className="space-y-6">
              <div className="space-y-2 rounded-3xl border border-brand-border bg-brand-surface p-6 text-sm">
                <h4 className="font-bold">Judging and certificates</h4>
                {!workflow && <p>{workflowError || 'Loading workflow status…'}</p>}
                {workflow && <>
                  <p>{workflow.startedAt ? workflow.submitted + ' of ' + workflow.assigned + ' evaluations submitted' : 'Judging has not started'}</p>
                  <p>{workflow.publishedAt ? 'Results published' : 'Results unpublished'}</p>
                  <p>{workflow.certificates} certificates issued</p>
                </>}
              </div>
              <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider">
                  Registration Capacity
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-brand-muted">Slots Filled</span>
                    <span className="text-brand-text font-mono">
                      {event.registrationCount || 0} / {event.capacity}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-brand-bg border border-brand-border rounded-full overflow-hidden">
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

              <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-3">
                <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider">
                  Timeline Milestones
                </h4>
                <div className="space-y-3 text-xs text-brand-muted">
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-brand-text block">Registration Deadline</span>
                      <span>{deadlineFormatted}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-brand-text block">Event Starts</span>
                      <span>{startDateFormatted}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-brand-text block">Event Concludes</span>
                      <span>{endDateFormatted}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'forms' && (
          <>
            <RegistrationSharing event={event} />
            <RegistrationFormEditor
              fields={formFields}
              setFields={setFormFields}
              details={formDetails}
              setDetails={setFormDetails}
              eventTitle={event.title}
              protectedFields={event.hasRegistrations ? event.formSchema : []}
              availability={registrationAvailability(event) || 'Accepting registrations'}
              published={event.formPublished}
              closed={['completed', 'cancelled'].includes(event.status)}
              saving={saving}
              error={formError}
              onSave={handleSaveFormSchema}
            />
          </>
        )}

        {activeTab === 'participants' && (
          <ParticipantSpreadsheet key={id} event={event} onSummary={updateRegistrationSummary} />
        )}

        {activeTab === 'emails' && <EmailWorkspace key={id} event={event} />}

        {/* Tab 4: Judging & Rubrics */}
        {activeTab === 'judging' && (
          <JudgingWorkspace key={id} event={event}
            rubricSaved={!saving && JSON.stringify(rubricCriteria) === JSON.stringify(event.rubric ?? [])}
            onResults={() => setActiveTab('results')} onChanged={async () => {
              const response = await eventsApi.getEventById(id);
              setEvent(response.event);
              if (response.event.judgingStartedAt) setRubricCriteria(response.event.rubric);
            }}>
          <div className="bg-brand-surface rounded-3xl border border-brand-border p-8 shadow-xs space-y-8">
            <div className="border-b border-brand-border pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-brand-text">Digital Evaluation Rubrics</h3>
                <p className="text-xs text-brand-muted mt-1">
                  Define weighted scoring criteria for judges to evaluate candidate submissions.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveRubrics}
                disabled={saving || Boolean(event.judgingStartedAt)}
                icon={CheckCircle2}
              >
                {saving ? 'Saving...' : 'Save Rubric'}
              </Button>
            </div>

            <p className="text-sm">{event.judgingStartedAt ? 'The rubric is locked.' : 'Save before generating the first marksheet. Weights are scaled to 100%. Blank weights use the average entered weight, or equal weights if all are blank.'}</p>
            <fieldset disabled={Boolean(event.judgingStartedAt)} className="space-y-5">
            <div className="space-y-3">
              {rubricCriteria.map((crit, index) => (
                <div
                  key={crit.id || index}
                  className="space-y-3 rounded-2xl border border-brand-border bg-brand-bg p-4"
                >
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="space-y-1 text-xs">Criterion
                      <input className="block w-full rounded-lg border bg-brand-surface p-2" maxLength={120} value={crit.name} onChange={(e) => changeCriterion(index, { name: e.target.value })} />
                    </label>
                    <label className="space-y-1 text-xs">Description
                      <input className="block w-full rounded-lg border bg-brand-surface p-2" maxLength={500} value={crit.description || ''} onChange={(e) => changeCriterion(index, { description: e.target.value })} />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs">Max marks
                      <input className="ml-2 w-20 rounded-lg border p-1" type="number" min="1" max="100" step="any" value={crit.maxScore ?? ''} onChange={(e) => changeCriterion(index, { maxScore: e.target.value === '' ? undefined : Number(e.target.value) })} />
                    </label>
                    <label className="text-xs">Weight %
                      <input className="ml-2 w-20 rounded-lg border p-1" type="number" min="0" max="100" step="any" value={crit.weight ?? ''} onChange={(e) => {
                        changeCriterion(index, { weight: e.target.value === '' ? undefined : Number(e.target.value) });
                      }} />
                    </label>
                    <Button size="sm" variant="secondary" disabled={index === 0} onClick={() => moveCriterion(index, -1)}>Move up</Button>
                    <Button size="sm" variant="secondary" disabled={index === rubricCriteria.length - 1} onClick={() => moveCriterion(index, 1)}>Move down</Button>
                    <button
                      onClick={() => handleRemoveRubricCriterion(index)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Remove criterion"
                      aria-label="Remove criterion"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Criterion */}
            <div className="p-6 bg-brand-surface border border-brand-border rounded-2xl space-y-4">
              <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-accent" />
                Add Scoring Criterion
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={newCritName}
                    onChange={(e) => setNewCritName(e.target.value)}
                    placeholder="Criterion name (e.g. Code Architecture, UI/UX, Scalability)"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    value={newCritDesc}
                    onChange={(e) => setNewCritDesc(e.target.value)}
                    placeholder="Description (optional)"
                    className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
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
                    className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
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
            </fieldset>
          </div>
          </JudgingWorkspace>
        )}

        {activeTab === 'results' && <ResultsWorkspace key={id} event={event} />}

        {activeTab === 'certificates' && <CertificatesWorkspace key={id} event={event} />}

        {/* Tab 7: Settings & Danger Zone */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            {/* General Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="bg-brand-surface rounded-3xl border border-brand-border p-8 shadow-xs space-y-6"
            >
              <div className="border-b border-brand-border pb-4">
                <h3 className="text-lg font-bold text-brand-text">General Event Configuration</h3>
                <p className="text-xs text-brand-muted">Update event title, description, or capacity.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-brand-text uppercase">Event Title</label>
                  <input
                    type="text"
                    value={settingsData.title}
                    onChange={(e) => setSettingsData({ ...settingsData, title: e.target.value })}
                    className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-brand-text uppercase">Description</label>
                  <textarea
                    rows={3}
                    value={settingsData.description}
                    onChange={(e) =>
                      setSettingsData({ ...settingsData, description: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-brand-text uppercase">
                      Venue or Meeting Link
                    </label>
                    <input
                      type="text"
                      value={settingsData.venueOrLink}
                      onChange={(e) =>
                        setSettingsData({ ...settingsData, venueOrLink: e.target.value })
                      }
                      className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
                    />
                  </div>

                  <div className="space-y-2">
                  <label className="block text-xs font-semibold" htmlFor="event-registration-deadline">Registration deadline</label>
                  <input id="event-registration-deadline" className="w-full rounded-xl border bg-brand-bg px-4 py-2"
                    type="datetime-local" value={settingsData.registrationDeadline} required disabled={Boolean(event.judgingStartedAt)}
                    onChange={(e) => setSettingsData({ ...settingsData, registrationDeadline: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-brand-text uppercase">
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
                      className="w-full px-4 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs text-brand-text focus:outline-none focus:border-[#E64B24]"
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
                    Deleting this event removes the workspace and releases one quota slot. Issued certificate verification records and claimed downloads are retained independently.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-brand-surface border border-rose-200 rounded-2xl space-y-3">
                <p className="text-xs text-brand-text font-medium">
                  To confirm permanent deletion, type <strong className="text-rose-600 font-mono">DELETE</strong> below:
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    aria-label="Type DELETE to confirm event deletion"
                    placeholder="Type DELETE"
                    className="px-4 py-2 border border-rose-300 rounded-xl text-xs text-brand-text focus:outline-none focus:border-rose-600"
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
