import { request } from './auth';

const base = (eventId) => `/api/events/${eventId}/emails`;

export const emailsApi = {
  getOverview: (eventId) => request(`${base(eventId)}/overview`),
  updateSettings: (eventId, autoConfirmEmail) =>
    request(`${base(eventId)}/settings`, { method: 'PATCH', body: { autoConfirmEmail } }),

  listRecipients: (eventId) => request(`${base(eventId)}/recipients`),
  listTemplates: (eventId) => request(`${base(eventId)}/templates`),
  createTemplate: (eventId, data) =>
    request(`${base(eventId)}/templates`, { method: 'POST', body: data }),
  updateTemplate: (eventId, templateId, data) =>
    request(`${base(eventId)}/templates/${templateId}`, { method: 'PATCH', body: data }),
  duplicateTemplate: (eventId, templateId) =>
    request(`${base(eventId)}/templates/${templateId}/duplicate`, { method: 'POST' }),
  deleteTemplate: (eventId, templateId) =>
    request(`${base(eventId)}/templates/${templateId}`, { method: 'DELETE' }),

  preview: (eventId, data) =>
    request(`${base(eventId)}/preview`, { method: 'POST', body: data }),
  sendTest: (eventId, data) =>
    request(`${base(eventId)}/test`, { method: 'POST', body: data }),

  listCampaigns: (eventId) => request(`${base(eventId)}/campaigns`),
  createCampaign: (eventId, data) =>
    request(`${base(eventId)}/campaigns`, { method: 'POST', body: data }),
  getCampaign: (eventId, campaignId) =>
    request(`${base(eventId)}/campaigns/${campaignId}`),
  retryCampaign: (eventId, campaignId) =>
    request(`${base(eventId)}/campaigns/${campaignId}/retry`, { method: 'POST' }),
};

export default emailsApi;
