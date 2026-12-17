const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/* ============ Core Fetch Wrapper ============ */

export async function apiFetch(path, { token, ...options } = {}) {
  const authToken = token ?? localStorage.getItem('token');

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...options.headers,
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const fieldErrors = data.errors?.fieldErrors
      ? Object.values(data.errors.fieldErrors).flat().filter(Boolean)
      : [];
    const detail = fieldErrors.length ? `: ${fieldErrors[0]}` : '';
    throw new Error(
      `${data.message || `Request failed (${res.status})`}${detail}`
    );
  }

  return data;
}

/* Alias so components importing apiRequest (Projects.jsx, ProgressHistory.jsx) work */
export const apiRequest = apiFetch;

/* ============ Auth Endpoints ============ */

export const authApi = {
  login: (credentials) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (payload) =>
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

/* ============ Dashboard Endpoints ============ */

export const dashboardApi = {
  getSummary: (token) => apiFetch('/dashboard/summary', { token }),
};

/* ============ Projects Endpoints ============ */

export const projectsApi = {
  getAll: (token) => apiFetch('/projects', { token }),

  getById: (id, token) => apiFetch(`/projects/${id}`, { token }),

  getUpdates: (id, token) =>
    apiFetch(`/projects/${id}/updates`, { token }).catch(() => ({
      updates: [],
    })),

  create: (payload, token) =>
    apiFetch('/projects', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }),

  update: (id, payload, token) =>
    apiFetch(`/projects/${id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    }),

  remove: (id, token) =>
    apiFetch(`/projects/${id}`, {
      method: 'DELETE',
      token,
    }),
};

export default apiFetch;