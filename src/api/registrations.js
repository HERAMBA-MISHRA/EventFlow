import { API_BASE, ApiError, request } from './auth';

async function requireResponse(response) {
  if (response.ok) return response;
  const error = await response.json().catch(() => ({}));
  throw new ApiError(response.status, error.message || 'Unable to complete the request.', error.code, error.errors);
}

async function guestRequest(slug, answers) {
  const options = answers === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  };
  const response = await fetch(`${API_BASE}/api/register/${encodeURIComponent(slug)}`, { ...options, credentials: 'omit' });
  const result = await (await requireResponse(response)).json();
  if (answers === undefined) return result;
  return { ...result, confirmationEmailStatus: response.headers.get('X-Confirmation-Email-Status') };
}

const rosterPath = (eventId) => `/api/events/${eventId}/registrations`;

export const registrationsApi = {
  publicForm: (slug) => guestRequest(slug),
  submit: (slug, answers) => guestRequest(slug, answers),
  list: (eventId, query, signal) => request(`${rosterPath(eventId)}?${new URLSearchParams(query)}`, { signal }),
  add: (eventId, answers) => request(rosterPath(eventId), { method: 'POST', body: { answers } }),
  change: (eventId, id, updates) => request(`${rosterPath(eventId)}/${id}`, { method: 'PATCH', body: updates }),
  remove: (eventId, id) => request(`${rosterPath(eventId)}/${id}`, { method: 'DELETE' }),
  export: (eventId, format, query) => request(`${rosterPath(eventId)}/export`, {
    method: 'POST', responseType: 'blob', body: { ...query, format },
  }),
};

export function readAnswers(form, fields) {
  const data = new FormData(form);
  return Object.fromEntries(fields.flatMap(({ id, type }) => {
    if (type === 'checkbox') return [[id, data.has(id)]];
    const value = data.get(id);
    if (value === null || value === '') return [];
    return [[id, type === 'number' ? Number(value) : value]];
  }));
}
