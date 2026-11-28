import { API_BASE, request } from './auth';

export const judging = (id, path = '', options) => request('/api/events/' + id + '/judging' + path, options);
export async function judge(token, path = '', { method = 'GET', body } = {}) {
  const response = await fetch(API_BASE + '/api/judge/marksheet' + path, {
    method, credentials: 'omit', keepalive: method === 'PUT',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'The marksheet request failed.');
  return data;
}
export const post = (body) => ({ method: 'POST', body });
