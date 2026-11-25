import { request, ApiError } from './auth';

/**
 * EventFlow Events API Client
 * Manages organizer event lifecycle, CRUD operations, quota monitoring,
 * and workspace configurations with CSRF security and HttpOnly session cookies.
 */
export const eventsApi = {
  /**
   * Fetches all events owned by the authenticated organizer and current quota metrics.
   * @returns {Promise<{ success: boolean, events: Array, quota: { used: number, max: number, remaining: number } }>}
   */
  getEvents: async () => {
    return request('/api/events', {
      method: 'GET',
    });
  },

  /**
   * Fetches a single event by ID (workspace details, forms, rubrics).
   * @param {string} id - The MongoDB ObjectId of the event
   * @returns {Promise<{ success: boolean, event: Object }>}
   */
  getEventById: async (id) => {
    return request(`/api/events/${id}`, {
      method: 'GET',
    });
  },

  /**
   * Creates a new event with quota reservation (max 5 events).
   * @param {Object} eventData - Form values matching createEventSchema
   * @returns {Promise<{ success: boolean, event: Object, quota: Object }>}
   */
  createEvent: async (eventData) => {
    return request('/api/events', {
      method: 'POST',
      body: eventData,
    });
  },

  /**
   * Updates an existing event by ID (status, details, formSchema, rubrics).
   * @param {string} id - The MongoDB ObjectId of the event
   * @param {Object} updateData - Partial update payload
   * @returns {Promise<{ success: boolean, event: Object }>}
   */
  updateEvent: async (id, updateData) => {
    return request(`/api/events/${id}`, {
      method: 'PATCH',
      body: updateData,
    });
  },

  /**
   * Permanently deletes an event and releases 1 quota slot.
   * @param {string} id - The MongoDB ObjectId of the event
   * @returns {Promise<{ success: boolean, message: string, quota: Object }>}
   */
  deleteEvent: async (id) => {
    return request(`/api/events/${id}`, {
      method: 'DELETE',
    });
  },
};

export default eventsApi;
