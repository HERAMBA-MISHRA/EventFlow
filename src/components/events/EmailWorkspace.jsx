import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Mail,
  Send,
  FileText,
  History,
  Plus,
  Copy,
  Trash2,
  Edit3,
  Eye,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { emailsApi } from '../../api/emails';
import {
  EMAIL_PLACEHOLDERS,
  EMAIL_TEMPLATE_TYPES,
} from '../../../shared/emailTemplates.js';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const inputCls =
  'w-full rounded-xl border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-brand-text focus:border-[#E64B24] focus:outline-none';

const statusBadgeVariant = {
  pending: 'gray',
  processing: 'gold',
  provider_accepted: 'success',
  delivered: 'success',
  completed: 'success',
  completed_with_errors: 'gold',
  failed: 'rust',
  bounced: 'rust',
};

const statusLabel = {
  pending: 'Pending',
  processing: 'Processing',
  provider_accepted: 'Provider Accepted',
  delivered: 'Delivered',
  completed: 'Completed',
  completed_with_errors: 'Completed with Errors',
  failed: 'Failed',
  bounced: 'Bounced',
};

export function EmailWorkspace({ event }) {
  const { user } = useAuth();
  const eventId = event._id;

  const [subTab, setSubTab] = useState('compose');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [overview, setOverview] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [activeParticipants, setActiveParticipants] = useState([]);
  const initializedForEvent = useRef(null);

  // Compose & Send state
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [recipientScope, setRecipientScope] = useState('all_active');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [previewParticipantId, setPreviewParticipantId] = useState('');
  const [previewResult, setPreviewResult] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Template editor state
  const [editingTemplate, setEditingTemplate] = useState(null); // null or { _id?, name, type, subject, body }
  const [templatePreview, setTemplatePreview] = useState(null);

  // Campaign details drawer state
  const [activeCampaignId, setActiveCampaignId] = useState(null);
  const [campaignDetail, setCampaignDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const provider = overview?.provider;
  const providerLabel = { gmail: 'Gmail SMTP', resend: 'Resend', 'test-mock': 'Test provider' }[provider?.provider] || 'Email provider';

  const flashSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4500);
  };

  const loadWorkspace = useCallback(async () => {
    try {
      setError('');
      const [ov, tplRes, regRes] = await Promise.all([
        emailsApi.getOverview(eventId),
        emailsApi.listTemplates(eventId),
        emailsApi.listRecipients(eventId),
      ]);
      setOverview(ov);
      setCampaigns(ov.campaigns || []);
      const loadedTemplates = tplRes.templates || [];
      setTemplates(loadedTemplates);
      const participants = (regRes.recipients || []).map(({ _id, ...row }) => ({ ...row, id: _id }));
      setActiveParticipants(participants);
      const availableIds = new Set(participants.map(({ id }) => id));
      setSelectedIds((previous) => new Set([...previous].filter((id) => availableIds.has(id))));
      setPreviewParticipantId((previous) => availableIds.has(previous) ? previous : '');

      setSelectedTemplateId((previous) => loadedTemplates.some((template) => template._id === previous) ? previous : '');
      if (initializedForEvent.current !== eventId && loadedTemplates.length > 0) {
        initializedForEvent.current = eventId;
        const defaultAnn =
          loadedTemplates.find((t) => t.type === 'general_announcement') || loadedTemplates[0];
        setSelectedTemplateId(defaultAnn._id);
        setSubject(defaultAnn.subject);
        setBody(defaultAnn.body);
        setCampaignName(`${defaultAnn.name} — ${event.title}`.slice(0, 140));
      }
    } catch (err) {
      setError(err.message || 'Unable to load email workspace.');
    } finally {
      setLoading(false);
    }
  }, [eventId, event.title]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Poll campaigns while any campaign is pending or processing
  useEffect(() => {
    const hasInFlight = campaigns.some((c) => ['pending', 'processing'].includes(c.status));
    if (!hasInFlight) return undefined;
    const timer = window.setInterval(async () => {
      try {
        const ov = await emailsApi.getOverview(eventId);
        setOverview(ov);
        setCampaigns(ov.campaigns || []);
        if (activeCampaignId) {
          const detail = await emailsApi.getCampaign(eventId, activeCampaignId);
          setCampaignDetail(detail);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [campaigns, eventId, activeCampaignId]);

  const handleToggleAutoConfirm = async () => {
    if (!overview) return;
    try {
      setBusy(true);
      setError('');
      const next = !overview.autoConfirmEmail;
      const res = await emailsApi.updateSettings(eventId, next);
      setOverview((prev) => ({ ...prev, autoConfirmEmail: res.autoConfirmEmail }));
      flashSuccess(`Automatic registration confirmation ${res.autoConfirmEmail ? 'enabled' : 'disabled'}.`);
    } catch (err) {
      setError(err.message || 'Failed to update auto-confirmation setting.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyTemplate = (tplId) => {
    setSelectedTemplateId(tplId);
    const tpl = templates.find((t) => t._id === tplId);
    if (tpl) {
      setSubject(tpl.subject);
      setBody(tpl.body);
      if (!campaignName.trim()) {
        setCampaignName(`${tpl.name} — ${event.title}`.slice(0, 140));
      }
      setPreviewResult(null);
    }
  };

  const insertPlaceholder = (key, target = 'compose') => {
    const token = `{{${key}}}`;
    if (target === 'template' && editingTemplate) {
      setEditingTemplate((prev) => ({ ...prev, body: `${prev.body}${prev.body && !prev.body.endsWith(' ') ? ' ' : ''}${token}` }));
    } else {
      setBody((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token}`);
    }
  };

  const filteredParticipants = activeParticipants.filter((p) => {
    if (!recipientSearch.trim()) return true;
    const q = recipientSearch.trim().toLowerCase();
    return (
      p.fullName?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q) ||
      p.registrationId?.toLowerCase().includes(q)
    );
  });

  const exactRecipientCount =
    recipientScope === 'all_active'
      ? overview?.stats?.eligibleRecipients ?? activeParticipants.length
      : recipientScope === 'filtered'
        ? filteredParticipants.length
        : selectedIds.size;

  const handlePreview = async (subj, bdy, regId, target = 'compose') => {
    try {
      setBusy(true);
      setError('');
      const res = await emailsApi.preview(eventId, {
        subject: subj,
        body: bdy,
        registrationId: regId || null,
      });
      if (target === 'template') setTemplatePreview(res);
      else setPreviewResult(res);
    } catch (err) {
      setError(err.message || 'Unable to generate preview.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendTest = async () => {
    try {
      setBusy(true);
      setError('');
      const res = await emailsApi.sendTest(eventId, {
        subject,
        body,
        registrationId: previewParticipantId || null,
      });
      flashSuccess(res.message || `Test email accepted for ${user?.email}.`);
    } catch (err) {
      setError(err.message || 'Failed to send test email.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSendCampaign = async () => {
    try {
      setBusy(true);
      setError('');
      const res = await emailsApi.createCampaign(eventId, {
        name: campaignName.trim() || `Campaign — ${event.title}`,
        templateId: selectedTemplateId || null,
        subject,
        body,
        expectedRecipientCount: exactRecipientCount,
        recipientFilter: {
          scope: recipientScope,
          q: recipientScope === 'filtered' ? recipientSearch.trim() : '',
          registrationIds: recipientScope === 'selected' ? [...selectedIds] : [],
        },
      });
      setConfirmOpen(false);
      flashSuccess(`Campaign "${res.campaign.name}" queued for ${res.campaign.totalRecipients} recipient(s).`);
      setSubTab('history');
      setActiveCampaignId(res.campaign._id);
      await loadWorkspace();
      const detail = await emailsApi.getCampaign(eventId, res.campaign._id);
      setCampaignDetail(detail);
    } catch (err) {
      setConfirmOpen(false);
      if (err.code === 'RECIPIENTS_CHANGED') await loadWorkspace();
      setError(err.message || 'Failed to launch email campaign.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!editingTemplate) return;
    try {
      setBusy(true);
      setError('');
      const payload = {
        name: editingTemplate.name,
        type: editingTemplate.type,
        subject: editingTemplate.subject,
        body: editingTemplate.body,
      };
      if (editingTemplate._id) {
        await emailsApi.updateTemplate(eventId, editingTemplate._id, payload);
        flashSuccess('Email template updated.');
      } else {
        await emailsApi.createTemplate(eventId, payload);
        flashSuccess('Email template created.');
      }
      setEditingTemplate(null);
      setTemplatePreview(null);
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Failed to save template.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateTemplate = async (templateId) => {
    try {
      setBusy(true);
      setError('');
      await emailsApi.duplicateTemplate(eventId, templateId);
      flashSuccess('Template duplicated.');
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Failed to duplicate template.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    if (!window.confirm('Delete this email template?')) return;
    try {
      setBusy(true);
      setError('');
      await emailsApi.deleteTemplate(eventId, templateId);
      flashSuccess('Template deleted.');
      await loadWorkspace();
    } catch (err) {
      setError(err.message || 'Failed to delete template.');
    } finally {
      setBusy(false);
    }
  };

  const handleInspectCampaign = async (campaignId) => {
    try {
      setActiveCampaignId(campaignId);
      setLoadingDetail(true);
      const detail = await emailsApi.getCampaign(eventId, campaignId);
      setCampaignDetail(detail);
    } catch (err) {
      setError(err.message || 'Unable to load campaign delivery records.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleRetryFailed = async (campaignId) => {
    try {
      setBusy(true);
      setError('');
      const res = await emailsApi.retryCampaign(eventId, campaignId);
      if (res.retriedCount) flashSuccess(`Queued ${res.retriedCount} failed email(s) for retry.`);
      setActiveCampaignId(campaignId);
      await loadWorkspace();
      if (!res.retriedCount) setError('No failed emails are eligible for another attempt.');
      const detail = await emailsApi.getCampaign(eventId, campaignId);
      setCampaignDetail(detail);
    } catch (err) {
      setError(err.message || 'Unable to retry failed deliveries.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-brand-surface rounded-3xl border border-brand-border p-12 flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-7 h-7 text-brand-accent animate-spin" />
        <p className="text-sm font-medium text-brand-muted">Loading email workspace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Provider & Auto-Confirmation Overview */}
      <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-brand-border pb-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-brand-text">Event Email Communication</h3>
              {provider && (
                <Badge variant={provider.configured ? 'success' : 'gold'} size="sm">
                  {providerLabel} · {provider.configured ? 'Configured' : 'Provider Not Configured'}
                </Badge>
              )}
            </div>
            <p className="text-xs text-brand-muted">
              Manage reusable templates, automatic registration confirmations, and tracked participant campaigns.
            </p>
            {provider?.from && <p className="mt-1 text-xs text-brand-muted">Sender {provider.from}</p>}
            {provider?.configurationWarning && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 mt-2 text-xs text-amber-800">{provider.configurationWarning}</p>
            )}
            {provider && !provider.configured && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2">
                {provider.configurationError || 'Set RESEND_API_KEY and EMAIL_FROM in the backend environment.'}
                {' '}Attempts without configuration are recorded as failed.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 bg-brand-bg border border-brand-border rounded-2xl px-4 py-2.5">
            <div className="text-right">
              <span className="text-xs font-bold text-brand-text block">Auto-Confirm Registrations</span>
              <span className="text-[0.6875rem] text-brand-muted">
                {overview?.autoConfirmEmail ? 'Sends on public signup' : 'Disabled for new signups'}
              </span>
            </div>
            <Button
              size="sm"
              variant={overview?.autoConfirmEmail ? 'primary' : 'secondary'}
              disabled={busy}
              onClick={handleToggleAutoConfirm}
            >
              {overview?.autoConfirmEmail ? 'Enabled' : 'Disabled'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Templates', value: overview?.stats?.templates ?? 0 },
            { label: 'Campaigns', value: overview?.stats?.campaigns ?? 0 },
            { label: 'Active Recipients', value: overview?.stats?.eligibleRecipients ?? 0 },
            { label: 'Provider Accepted', value: overview?.stats?.accepted ?? 0 },
            { label: 'Failed', value: overview?.stats?.failed ?? 0 },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl bg-brand-bg border border-brand-border p-3.5">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-brand-muted block">{item.label}</span>
              <span className="text-2xl font-extrabold text-brand-text font-mono">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-rose-800 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="text-xs font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {successMsg && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'compose', label: 'Compose & Send', icon: Send },
          { id: 'templates', label: `Templates (${templates.length})`, icon: FileText },
          { id: 'history', label: `Campaign History (${campaigns.length})`, icon: History },
        ].map((item) => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <Button
              key={item.id}
              size="sm"
              variant={active ? 'primary' : 'secondary'}
              icon={Icon}
              iconPosition="left"
              onClick={() => setSubTab(item.id)}
            >
              {item.label}
            </Button>
          );
        })}
      </div>

      {/* Sub-tab 1: Compose & Send */}
      {subTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-xs font-bold text-brand-text">
                <span>LOAD TEMPLATE</span>
                <select
                  className={inputCls}
                  value={selectedTemplateId}
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                >
                  <option value="">Custom message</option>
                  {templates.map((tpl) => (
                    <option key={tpl._id} value={tpl._id}>
                      {tpl.name} ({EMAIL_TEMPLATE_TYPES[tpl.type] || tpl.type})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs font-bold text-brand-text">
                <span>CAMPAIGN NAME</span>
                <input
                  className={inputCls}
                  maxLength={160}
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder={`Announcement — ${event.title}`}
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-bold text-brand-text">
              <span>EMAIL SUBJECT</span>
              <input
                className={inputCls}
                maxLength={200}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject..."
              />
            </label>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-brand-text">EMAIL BODY</span>
                <span className="text-[0.6875rem] text-brand-muted">Click a placeholder to insert:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EMAIL_PLACEHOLDERS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => insertPlaceholder(p.key, 'compose')}
                    className="px-2.5 py-1 rounded-full bg-brand-bg border border-brand-border hover:border-[#E64B24] text-[0.6875rem] font-mono text-brand-text hover:text-brand-accent transition-colors cursor-pointer"
                  >
                    {`{{${p.key}}}`}
                  </button>
                ))}
              </div>
              <textarea
                rows={10}
                maxLength={10000}
                className={inputCls}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your personalized email message..."
              />
            </div>

            {/* Recipient Selection */}
            <div className="rounded-2xl bg-brand-bg border border-brand-border p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-brand-text uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-brand-accent" />
                  Recipients (Cancelled participants excluded)
                </h4>
                <Badge variant="navy" size="sm">
                  {exactRecipientCount} recipient{exactRecipientCount === 1 ? '' : 's'} selected
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all_active', label: `All Active (${overview?.stats?.eligibleRecipients ?? 0})` },
                  { id: 'filtered', label: 'Filter by Search' },
                  { id: 'selected', label: 'Select Individual Participants' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRecipientScope(opt.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      recipientScope === opt.id
                        ? 'bg-[#E64B24] text-white border-[#E64B24]'
                        : 'bg-brand-surface text-brand-text border-brand-border hover:border-[#E64B24]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {recipientScope !== 'all_active' && (
                <div className="space-y-2">
                  <input
                    className={inputCls}
                    placeholder="Search active participants by name, email, or registration ID..."
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                  />
                  {recipientScope === 'selected' && (
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-brand-border bg-brand-surface divide-y divide-brand-border">
                      {filteredParticipants.length === 0 ? (
                        <p className="p-3 text-xs text-brand-muted">No active participants match your search.</p>
                      ) : (
                        filteredParticipants.map((p) => {
                          const checked = selectedIds.has(p.id);
                          return (
                            <label key={p.id} className="flex items-center gap-3 px-3 py-2 text-xs hover:bg-brand-bg cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = new Set(selectedIds);
                                  if (e.target.checked) next.add(p.id);
                                  else next.delete(p.id);
                                  setSelectedIds(next);
                                }}
                              />
                              <span className="font-semibold text-brand-text">{p.fullName}</span>
                              <span className="text-brand-muted truncate">{p.email}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Eye}
                  disabled={busy || !subject.trim() || !body.trim()}
                  onClick={() => handlePreview(subject, body, previewParticipantId, 'compose')}
                >
                  Preview Email
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Mail}
                  disabled={busy || !subject.trim() || !body.trim()}
                  onClick={handleSendTest}
                >
                  Send Test to {user?.email || 'Me'}
                </Button>
              </div>
              <Button
                size="md"
                variant="primary"
                icon={Send}
                disabled={busy || exactRecipientCount === 0 || !subject.trim() || !body.trim()}
                onClick={() => setConfirmOpen(true)}
              >
                Review & Send Campaign ({exactRecipientCount})
              </Button>
            </div>
          </div>

          {/* Personalized Preview Card */}
          <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-4">
            <h4 className="text-sm font-bold text-brand-text flex items-center gap-2">
              <Eye className="w-4 h-4 text-brand-accent" />
              Personalized Preview
            </h4>
            <label className="block space-y-1 text-xs font-semibold text-brand-muted">
              <span>Preview with participant</span>
              <select
                className={inputCls}
                value={previewParticipantId}
                onChange={(e) => setPreviewParticipantId(e.target.value)}
              >
                <option value="">Sample Participant Data</option>
                {activeParticipants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.email})
                  </option>
                ))}
              </select>
            </label>
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              disabled={busy || !subject.trim() || !body.trim()}
              onClick={() => handlePreview(subject, body, previewParticipantId, 'compose')}
            >
              Generate Personalized Preview
            </Button>

            {previewResult ? (
              <div className="rounded-2xl border border-brand-border bg-brand-bg p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={previewResult.isSample ? 'gold' : 'success'} size="sm">
                    {previewResult.isSample ? 'Sample Data' : 'Actual Participant'}
                  </Badge>
                  <span className="text-brand-muted truncate">{previewResult.preview.recipientEmail}</span>
                </div>
                <div>
                  <span className="font-bold text-brand-text block">Subject:</span>
                  <p className="text-brand-text font-medium">{previewResult.preview.subject}</p>
                </div>
                <div className="border-t border-brand-border pt-2">
                  <p className="whitespace-pre-wrap text-brand-muted leading-relaxed">
                    {previewResult.preview.text}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-brand-muted leading-relaxed">
                Click <strong>Generate Personalized Preview</strong> to inspect how placeholders resolve before sending.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Campaign Confirmation Dialog */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-brand-surface rounded-3xl border border-brand-border max-w-md w-full p-6 shadow-xl space-y-4">
            <h4 className="text-lg font-bold text-brand-text">Confirm Email Campaign</h4>
            <p className="text-xs text-brand-muted leading-relaxed">
              Each participant receives an individual email — recipient addresses are never shared in To or CC fields.
            </p>
            <dl className="rounded-2xl bg-brand-bg border border-brand-border p-4 space-y-2 text-xs">
              <div>
                <dt className="font-bold text-brand-text">Campaign Name</dt>
                <dd className="text-brand-muted">{campaignName.trim() || `Campaign — ${event.title}`}</dd>
              </div>
              <div>
                <dt className="font-bold text-brand-text">Subject</dt>
                <dd className="text-brand-muted">{subject}</dd>
              </div>
              <div>
                <dt className="font-bold text-brand-text">Exact Recipients</dt>
                <dd className="text-brand-accent font-bold">{exactRecipientCount} active participant(s)</dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2 pt-2">
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" disabled={busy} onClick={handleConfirmSendCampaign}>
                {busy ? 'Queuing...' : 'Confirm & Send'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Templates */}
      {subTab === 'templates' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-brand-text">Event Email Templates</h4>
            <Button
              size="sm"
              variant="primary"
              icon={Plus}
              onClick={() => {
                setTemplatePreview(null);
                setEditingTemplate({
                  name: '',
                  type: 'general_announcement',
                  subject: '',
                  body: '',
                });
              }}
            >
              New Template
            </Button>
          </div>

          {editingTemplate && (
            <form onSubmit={handleSaveTemplate} className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <h5 className="font-bold text-brand-text">
                  {editingTemplate._id ? 'Edit Email Template' : 'Create Email Template'}
                </h5>
                <Button size="sm" variant="ghost" onClick={() => { setEditingTemplate(null); setTemplatePreview(null); }}>
                  Cancel
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1 text-xs font-bold text-brand-text">
                  <span>TEMPLATE NAME</span>
                  <input
                    required
                    maxLength={120}
                    className={inputCls}
                    value={editingTemplate.name}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                  />
                </label>
                <label className="block space-y-1 text-xs font-bold text-brand-text">
                  <span>PURPOSE / TYPE</span>
                  <select
                    className={inputCls}
                    value={editingTemplate.type}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, type: e.target.value })}
                  >
                    {Object.entries(EMAIL_TEMPLATE_TYPES).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-bold text-brand-text">
                <span>SUBJECT</span>
                <input
                  required
                  maxLength={200}
                  className={inputCls}
                  value={editingTemplate.subject}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                />
              </label>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {EMAIL_PLACEHOLDERS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => insertPlaceholder(p.key, 'template')}
                      className="px-2.5 py-1 rounded-full bg-brand-bg border border-brand-border hover:border-[#E64B24] text-[0.6875rem] font-mono text-brand-text cursor-pointer"
                    >
                      {`{{${p.key}}}`}
                    </button>
                  ))}
                </div>
                <textarea
                  required
                  rows={8}
                  maxLength={10000}
                  className={inputCls}
                  value={editingTemplate.body}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, body: e.target.value })}
                />
              </div>

              {templatePreview && (
                <div className="rounded-2xl border border-brand-border bg-brand-bg p-4 space-y-2 text-xs">
                  <Badge variant={templatePreview.isSample ? 'gold' : 'success'} size="sm">
                    {templatePreview.isSample ? 'Sample Preview' : 'Participant Preview'}
                  </Badge>
                  <p className="font-bold text-brand-text">{templatePreview.preview.subject}</p>
                  <p className="whitespace-pre-wrap text-brand-muted">{templatePreview.preview.text}</p>
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Eye}
                  disabled={busy || !editingTemplate.subject || !editingTemplate.body}
                  onClick={() => handlePreview(editingTemplate.subject, editingTemplate.body, previewParticipantId, 'template')}
                >
                  Preview Template
                </Button>
                <Button size="sm" variant="primary" type="submit" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Template'}
                </Button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <div key={tpl._id} className="bg-brand-surface rounded-3xl border border-brand-border p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="orange" size="sm">
                      {EMAIL_TEMPLATE_TYPES[tpl.type] || tpl.type}
                    </Badge>
                    <span className="text-[0.6875rem] text-brand-muted">
                      Updated {new Date(tpl.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h5 className="font-bold text-brand-text">{tpl.name}</h5>
                  <p className="text-xs font-semibold text-brand-muted line-clamp-1">Subject: {tpl.subject}</p>
                  <p className="text-xs text-brand-muted line-clamp-3 whitespace-pre-wrap">{tpl.body}</p>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#FCFAF8]">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      handleApplyTemplate(tpl._id);
                      setCampaignName(`${tpl.name} — ${event.title}`.slice(0, 140));
                      setSubTab('compose');
                    }}
                  >
                    Use in Compose
                  </Button>
                  <Button size="sm" variant="secondary" icon={Edit3} onClick={() => { setTemplatePreview(null); setEditingTemplate(tpl); }}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" icon={Copy} disabled={busy} onClick={() => handleDuplicateTemplate(tpl._id)}>
                    Duplicate
                  </Button>
                  <Button size="sm" variant="ghost" icon={Trash2} disabled={busy} onClick={() => handleDeleteTemplate(tpl._id)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Campaign History & Recipient Delivery Tracking */}
      {subTab === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-brand-text">Campaigns & Delivery Logs</h4>
            <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadWorkspace}>
              Refresh
            </Button>
          </div>

          {campaigns.length === 0 ? (
            <div className="bg-brand-surface rounded-3xl border border-brand-border p-12 text-center space-y-2">
              <p className="font-bold text-brand-text">No Email Campaigns Yet</p>
              <p className="text-xs text-brand-muted">
                Sent campaigns and automatic registration confirmations will appear here with per-recipient tracking.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {campaigns.map((camp) => {
                const progress = camp.totalRecipients
                  ? Math.round(((camp.acceptedCount + camp.failedCount) / camp.totalRecipients) * 100)
                  : 0;
                return (
                  <div key={camp._id} className="bg-brand-surface rounded-3xl border border-brand-border p-5 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h5 className="font-bold text-brand-text">{camp.name}</h5>
                          <Badge variant={statusBadgeVariant[camp.status] || 'gray'} size="sm">
                            {statusLabel[camp.status] || camp.status}
                          </Badge>
                          {camp.kind === 'auto_confirmation' && (
                            <Badge variant="navy" size="sm">Auto-Confirm</Badge>
                          )}
                        </div>
                        <p className="text-xs text-brand-muted">
                          Subject: <strong>{camp.subject}</strong> • {new Date(camp.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {camp.failedCount > 0 && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={RotateCcw}
                            disabled={busy}
                            onClick={() => handleRetryFailed(camp._id)}
                          >
                            Retry Failed ({camp.failedCount})
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={activeCampaignId === camp._id ? 'primary' : 'secondary'}
                          onClick={() => handleInspectCampaign(camp._id)}
                        >
                          Inspect Recipients
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[0.6875rem] font-semibold text-brand-muted">
                        <span>
                          {camp.acceptedCount} accepted • {camp.pendingCount + camp.processingCount} pending • {camp.failedCount} failed (of {camp.totalRecipients})
                        </span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full h-2 bg-brand-bg border border-brand-border rounded-full overflow-hidden">
                        <div className="h-full bg-[#E64B24] transition-all duration-300" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Recipient-Level Delivery Status Table */}
          {activeCampaignId && (
            <div className="bg-brand-surface rounded-3xl border border-brand-border p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="font-bold text-brand-text">
                  Recipient Delivery Status {campaignDetail?.campaign ? `— ${campaignDetail.campaign.name}` : ''}
                </h5>
                <Button size="sm" variant="ghost" onClick={() => { setActiveCampaignId(null); setCampaignDetail(null); }}>
                  Close
                </Button>
              </div>
              {loadingDetail ? (
                <p className="text-xs text-brand-muted">Loading delivery records...</p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-brand-border">
                  <table className="min-w-full text-left text-xs">
                    <thead className="bg-brand-bg border-b border-brand-border text-brand-text">
                      <tr>
                        <th className="px-4 py-3 font-bold">Recipient</th>
                        <th className="px-4 py-3 font-bold">Email</th>
                        <th className="px-4 py-3 font-bold">Status</th>
                        <th className="px-4 py-3 font-bold">Attempts</th>
                        <th className="px-4 py-3 font-bold">Provider Message ID</th>
                        <th className="px-4 py-3 font-bold">Error</th>
                        <th className="px-4 py-3 font-bold">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {(campaignDetail?.deliveries || []).map((row) => (
                        <tr key={row._id}>
                          <td className="px-4 py-3 font-medium text-brand-text">{row.recipientName || '—'}</td>
                          <td className="px-4 py-3 text-brand-muted">{row.recipientEmail}</td>
                          <td className="px-4 py-3">
                            <Badge variant={row.needsReview ? 'gold' : statusBadgeVariant[row.status] || 'gray'} size="sm">
                              {row.needsReview ? 'Needs Review' : statusLabel[row.status] || row.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-mono">{row.attemptCount}</td>
                          <td className="px-4 py-3 font-mono text-[0.6875rem] text-brand-muted">{row.providerMessageId || '—'}</td>
                          <td className="px-4 py-3 text-rose-700 max-w-xs truncate" title={row.lastError || ''}>
                            {row.lastError || '—'}
                          </td>
                          <td className="px-4 py-3 text-brand-muted whitespace-nowrap">
                            {new Date(row.updatedAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default EmailWorkspace;
