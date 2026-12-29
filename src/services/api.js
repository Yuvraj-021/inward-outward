const BASE = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_BASE_URL || '/api/v1';

const AUTH_STORAGE_KEY = 'inwardOutward.auth';

export function getStoredAuth() {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredAuth(auth) {
  if (!auth) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function clearStoredAuth() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function api(path, options = {}) {
  const auth = getStoredAuth();
  const headers = {
    'Content-Type': 'application/json',
    ...(auth?.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: 'सेवा उपलब्ध नाही' }));
    throw new Error(body.message || `HTTP ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const authApi = {
  regions: () => api('/auth/regions'),
  users: (regionId) => {
    const search = new URLSearchParams();
    if (regionId) search.set('regionId', regionId);
    const qs = search.toString();
    return api(`/auth/users${qs ? `?${qs}` : ''}`);
  },
  login: (username, password, regionId, subKaryasan) =>
    api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, regionId, subKaryasan: subKaryasan || null }),
    }),
  me: () => api('/auth/me'),
  logout: () => api('/auth/logout', { method: 'POST' }),
};

export const adminApi = {
  regions: () => api('/admin/regions'),
  createRegion: (body) =>
    api('/admin/regions', { method: 'POST', body: JSON.stringify(body) }),
  createYear: (body) =>
    api('/admin/years', { method: 'POST', body: JSON.stringify(body) }),
  activateYear: (regionId, year) =>
    api(`/admin/regions/${encodeURIComponent(regionId)}/activate-year/${year}`, {
      method: 'POST',
    }),
  users: () => api('/admin/users'),
  upsertUser: (body) =>
    api('/admin/users', { method: 'POST', body: JSON.stringify(body) }),
  summary: () => api('/admin/summary'),
  backup: ({ period, regionId, year, month }) => {
    const search = new URLSearchParams({ period });
    if (regionId) search.set('regionId', regionId);
    if (year) search.set('year', String(year));
    if (month) search.set('month', String(month));
    return api(`/admin/backup?${search.toString()}`);
  },
};

export const correspondenceApi = {
  list: (type, query = '') => {
    const search = new URLSearchParams({ type });
    if (query && query.trim()) search.set('q', query.trim());
    return api(`/letters?${search.toString()}`);
  },
  nextSerial: (type, date) => {
    const search = new URLSearchParams({ type });
    if (date) search.set('date', date);
    return api(`/letters/next-serial?${search.toString()}`);
  },
  create: (body) =>
    api('/letters', {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(body),
    }),
  update: (id, body) =>
    api(`/letters/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (id) =>
    api(`/letters/${id}`, {
      method: 'DELETE',
    }),
  get: (id) => api(`/letters/${id}`),
  getKaryasanAction: (id) => api(`/letters/${id}/karyasan-action`),
  saveKaryasanAction: (id, body) =>
    api(`/letters/${id}/karyasan-action`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  reminders: () => api('/reminders'),
  history: (id) => api(`/letters/${id}/history`),
  accessHistory: (id) => api(`/letters/${id}/access-history`),
  forward: (id, body) =>
    api(`/letters/${id}/forward`, { method: 'POST', body: JSON.stringify(body) }),
  decision: (id, body) =>
    api(`/letters/${id}/decision`, { method: 'POST', body: JSON.stringify(body) }),
  outward: (id, body) =>
    api(`/letters/${id}/outward`, { method: 'POST', body: JSON.stringify(body) }),
  dashboard: () => api('/reports/dashboard'),
};
