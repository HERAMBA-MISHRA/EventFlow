import { request } from './auth';

/**
 * EventFlow Administrator API Client
 * Connects Admin Dashboard to real MongoDB telemetry, organizer management,
 * and read-only platform event monitoring endpoints.
 */
export const adminApi = {
  /**
   * Fetches live platform metrics, recent events, and recent account registrations.
   */
  getOverview: async () => {
    return request('/api/admin/overview', {
      method: 'GET',
    });
  },

  /**
   * Lists organizer accounts with optional search and status filter.
   */
  getOrganizers: async ({ search = '', status = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'all') params.set('status', status);
    const qs = params.toString();
    return request(`/api/admin/organizers${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  /**
   * Fetches detailed organizer profile and their events.
   */
  getOrganizerById: async (id) => {
    return request(`/api/admin/organizers/${id}`, {
      method: 'GET',
    });
  },

  /**
   * Updates an organizer's account status ('active' or 'suspended').
   */
  updateOrganizerStatus: async (id, { status, reason = null }) => {
    return request(`/api/admin/organizers/${id}/status`, {
      method: 'PATCH',
      body: { status, reason },
    });
  },

  /**
   * Lists all platform events (read-only) with optional search, status, and type filters.
   */
  getEvents: async ({ search = '', status = 'all', type = 'all' } = {}) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'all') params.set('status', status);
    if (type && type !== 'all') params.set('type', type);
    const qs = params.toString();
    return request(`/api/admin/events${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  /**
   * Fetches read-only details of a single platform event.
   */
  getEventById: async (id) => {
    return request(`/api/admin/events/${id}`, {
      method: 'GET',
    });
  },
};

export default adminApi;
