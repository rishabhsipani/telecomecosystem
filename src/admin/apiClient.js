const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_KEY = 'ecosystem_studio_access_token_v1';

export function isBackendEnabled() {
  return Boolean(API_BASE);
}

export function getAccessToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAccessToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  if (!API_BASE) return null;
  const token = getAccessToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request('/auth/me'),
  listEcosystems: () => request('/ecosystems'),
  getPublicEcosystem: (id) => request(`/ecosystems/public/${encodeURIComponent(id)}`),
  createEcosystem: (payload) =>
    request('/ecosystems', { method: 'POST', body: JSON.stringify(payload) }),
  updateEcosystem: (id, patch) =>
    request(`/ecosystems/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  publishEcosystem: (id) =>
    request(`/ecosystems/${encodeURIComponent(id)}/publish`, { method: 'POST' }),
  draftEcosystem: (id) =>
    request(`/ecosystems/${encodeURIComponent(id)}/draft`, { method: 'POST' }),
  deleteEcosystem: (id) =>
    request(`/ecosystems/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listComponents: () => request('/components'),
  createComponent: (payload) =>
    request('/components', { method: 'POST', body: JSON.stringify(payload) }),
  updateComponent: (id, patch) =>
    request(`/components/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deleteComponent: (id) =>
    request(`/components/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  upsertHotspot: (payload) =>
    request('/hotspots', { method: 'POST', body: JSON.stringify(payload) }),
  updateHotspot: (id, patch) =>
    request(`/hotspots/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  deleteHotspot: (id) =>
    request(`/hotspots/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listMedia: () => request('/media'),
  uploadMedia: (file, extra = {}) => {
    const fd = new FormData();
    fd.append('file', file);
    if (extra.ecosystemId) fd.append('ecosystem_id', extra.ecosystemId);
    if (extra.componentId) fd.append('component_id', extra.componentId);
    return request('/media/upload', { method: 'POST', body: fd });
  },
  importCsv: (rows, fileName) =>
    request('/csv/import', {
      method: 'POST',
      body: JSON.stringify({ rows, fileName }),
    }),
  saveSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
