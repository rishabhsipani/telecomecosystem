const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const PUBLIC_APP_URL =
  import.meta.env.VITE_PUBLIC_APP_URL ||
  'https://rishabhsipani.github.io/telecomecosystem/';
const TOKEN_KEY = 'ecosystem_studio_access_token_v1';

export function isBackendEnabled() {
  return Boolean(API_BASE);
}

export function isPublicSupabaseEnabled() {
  return Boolean(API_BASE || (SUPABASE_URL && SUPABASE_ANON_KEY));
}

export function buildPublicShareUrl(ecosystemId) {
  const encodedId = encodeURIComponent(ecosystemId);
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `${window.location.origin}${window.location.pathname}?ecosystem=${encodedId}`;
    }
  }
  const base = PUBLIC_APP_URL.endsWith('/')
    ? PUBLIC_APP_URL
    : `${PUBLIC_APP_URL}/`;
  return `${base}?ecosystem=${encodedId}`;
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

function mapPublicHotspots(eco, hotspots) {
  return (hotspots || [])
    .filter((h) => h.components && h.components.status === 'published')
    .map((h) => {
      const c = h.components;
      const features = (c.component_features || [])
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map((f) => f.title)
        .filter(Boolean);
      const specs = (c.component_specifications || [])
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map((s) => ({ label: s.spec_key, value: s.spec_value }));

      return {
        id: c.id,
        name: c.title,
        category: c.category || 'GENERAL',
        x: Number(h.x),
        y: Number(h.y),
        icon: c.image_url || eco.image_url,
        description: c.short_description || '',
        connections: c.connected_systems || [],
        details: {
          purpose: c.detailed_description || c.short_description || '',
          functionality: '',
          applications: features.length ? features : c.applications || [],
          specs,
          externalLinks: c.external_links || [],
        },
      };
    });
}

async function fetchPublicFromSupabaseRest(ecosystemId) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Public ecosystem service is not configured.');
  }
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  };
  const encodedId = encodeURIComponent(ecosystemId);

  const ecoRes = await fetch(
    `${SUPABASE_URL}/rest/v1/ecosystems?id=eq.${encodedId}&status=eq.published&select=*`,
    { headers }
  );
  if (!ecoRes.ok) {
    throw new Error(`Unable to load ecosystem (${ecoRes.status}).`);
  }
  const ecos = await ecoRes.json();
  const eco = Array.isArray(ecos) ? ecos[0] : null;
  if (!eco) {
    throw new Error(
      'This ecosystem does not exist or is currently saved as a draft.'
    );
  }

  const hsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/hotspots?ecosystem_id=eq.${encodedId}&visible=eq.true&mapped=eq.true&order=display_order.asc&select=*,components(*,component_features(*),component_specifications(*))`,
    { headers }
  );
  if (!hsRes.ok) {
    throw new Error(`Unable to load ecosystem hotspots (${hsRes.status}).`);
  }
  const hotspots = await hsRes.json();

  return {
    ecosystem: eco,
    viewerData: {
      image: eco.image_url,
      imageWidth: eco.image_width || 1672,
      imageHeight: eco.image_height || 941,
      hotspots: mapPublicHotspots(eco, hotspots),
    },
  };
}

export async function fetchPublicEcosystemData(ecosystemId) {
  const isLocalHostPage =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');
  const apiIsLocalhost =
    API_BASE.includes('localhost') || API_BASE.includes('127.0.0.1');

  if (API_BASE && (isLocalHostPage || !apiIsLocalhost)) {
    try {
      const res = await api.getPublicEcosystem(ecosystemId);
      if (res?.viewerData) return res;
    } catch (err) {
      if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        throw err;
      }
      // If API returned 404/unpublished, propagate directly
      if (String(err?.message || '').toLowerCase().includes('not found')) {
        throw err;
      }
    }
  }

  return fetchPublicFromSupabaseRest(ecosystemId);
}
