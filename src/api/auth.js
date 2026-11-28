/**
 * EventFlow Authentication API Client
 * Secure client using native Fetch with HttpOnly session cookies & Double-Submit CSRF.
 * Supports Three-Role Authentication: admin, organizer, participant.
 */

export const API_BASE = import.meta.env?.VITE_API_URL?.replace(/\/$/, '') ?? (import.meta.env?.PROD ? '' : 'http://localhost:5000');

// In-memory CSRF token cache (never stored in localStorage or sessionStorage)
let inMemoryCsrfToken = null;

/**
 * Custom error class for API failures containing HTTP status, backend message,
 * code, and any field-level validation errors.
 */
export class ApiError extends Error {
  constructor(status, message, code = null, errors = null, actualRole = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors; // Array of { field, message }
    this.actualRole = actualRole;
  }
}

/**
 * Fetches a fresh CSRF token from the backend and initializes session cookie.
 *
 * @param {boolean} forceRefresh - If true, bypasses the in-memory cache
 * @returns {Promise<string>} - The CSRF token string
 */
export const getCsrfToken = async (forceRefresh = false) => {
  if (!forceRefresh && inMemoryCsrfToken) {
    return inMemoryCsrfToken;
  }

  try {
    const res = await fetch(`${API_BASE}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new ApiError(res.status, 'Failed to acquire security token.', 'CSRF_FETCH_FAILED');
    }

    const data = await res.json();
    if (data.success && data.csrfToken) {
      inMemoryCsrfToken = data.csrfToken;
      return inMemoryCsrfToken;
    }

    throw new ApiError(500, 'Security token not present in server response.', 'CSRF_MALFORMED');
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'Network error while initializing security token.', 'NETWORK_ERROR');
  }
};

/**
 * Internal wrapper around native fetch with automatic CSRF management,
 * HttpOnly credentials, and single-retry on CSRF expiration.
 */
export const request = async (endpoint, options = {}, isRetry = false) => {
  const { responseType, body: requestBody, ...fetchOptions } = options;
  const url = `${API_BASE}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

  const headers = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  let body = requestBody;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  // State-changing requests require CSRF token
  if (isMutating && !headers['x-csrf-token']) {
    const token = await getCsrfToken(isRetry);
    headers['x-csrf-token'] = token;
  }

  try {
    const res = await fetch(url, {
      ...fetchOptions,
      method,
      headers,
      body,
      credentials: 'include', // Guarantees session cookie transmission
    });
    if (res.ok && responseType === 'blob') return res.blob();

    // Parse JSON response safely
    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      data = { message: text };
    }

    // Handle CSRF expiration: retry once with a freshly fetched token
    if (res.status === 403 && data?.code === 'CSRF_FORBIDDEN' && !isRetry) {
      inMemoryCsrfToken = null;
      return request(endpoint, options, true);
    }

    if (!res.ok) {
      throw new ApiError(
        res.status,
        data?.message || `Request failed with status ${res.status}`,
        data?.code || null,
        data?.errors || null,
        data?.actualRole || null
      );
    }

    // If response included an updated CSRF token, update cache
    if (data?.csrfToken) {
      inMemoryCsrfToken = data.csrfToken;
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, 'Unable to connect to EventFlow server. Please check your connection.', 'NETWORK_ERROR');
  }
};

/**
 * Authentication API methods
 */
export const authApi = {
  getCsrfToken,

  /**
   * Registers a new user account (organizer or participant).
   * Does not log the user in automatically.
   */
  signup: async ({ name, email, password, confirmPassword, role }) => {
    if (!role || !['organizer', 'participant'].includes(role)) {
      throw new ApiError(400, 'A valid registration role (organizer or participant) must be explicitly provided.', 'INVALID_ROLE');
    }

    return request('/api/auth/signup', {
      method: 'POST',
      body: {
        name,
        email,
        password,
        confirmPassword,
        role,
      },
    });
  },

  /**
   * Authenticates a user with email, password, and optional role portal.
   * Browser stores HttpOnly session cookie automatically.
   */
  login: async ({ email, password, role }) => {
    return request('/api/auth/login', {
      method: 'POST',
      body: {
        email,
        password,
        ...(role ? { role } : {}),
      },
    });
  },

  /**
   * Destroys server-side session and clears authentication cookies.
   */
  logout: async () => {
    try {
      const res = await request('/api/auth/logout', {
        method: 'POST',
      });
      inMemoryCsrfToken = null;
      return res;
    } catch (error) {
      inMemoryCsrfToken = null;
      throw error;
    }
  },

  /**
   * Retrieves authenticated user's profile from the session.
   * Returns 401 when unauthenticated.
   */
  getMe: async () => {
    return request('/api/auth/me', {
      method: 'GET',
    });
  },
};

export default authApi;
