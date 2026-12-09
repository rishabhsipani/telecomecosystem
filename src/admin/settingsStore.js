const SETTINGS_KEY = 'ecosystem_studio_settings_v1';

export const DEFAULT_SETTINGS = {
  general: {
    platformName: 'Ecosystem Studio',
    platformTagline: 'Create, manage and publish interactive ecosystem experiences',
    platformDescription:
      'A centralized platform to build, manage and publish interactive ecosystem experiences with components, hotspots and rich media.',
    logoUrl: '',
    faviconUrl: '',
    defaultLandingPage: 'dashboard',
    itemsPerPage: 10,
    defaultStatus: 'draft',
    dateFormat: 'DD MMM YYYY',
    timeZone: 'Asia/Kolkata',
    allowPublicView: true,
  },
  users: [
    {
      id: 'usr-1',
      name: 'Rishabh Sipani',
      email: 'rishabh@ecosystem.studio',
      role: 'Super Admin',
      status: 'Active',
      lastActive: 'Just now',
    },
    {
      id: 'usr-2',
      name: 'Ananya Sharma',
      email: 'ananya@ecosystem.studio',
      role: 'Editor',
      status: 'Active',
      lastActive: '2 hours ago',
    },
  ],
  roles: {
    'Super Admin': {
      view: true,
      create: true,
      edit: true,
      delete: true,
      publish: true,
      manageUsers: true,
      manageSettings: true,
    },
    Admin: {
      view: true,
      create: true,
      edit: true,
      delete: true,
      publish: true,
      manageUsers: false,
      manageSettings: true,
    },
    Editor: {
      view: true,
      create: true,
      edit: true,
      delete: false,
      publish: false,
      manageUsers: false,
      manageSettings: false,
    },
    Viewer: {
      view: true,
      create: false,
      edit: false,
      delete: false,
      publish: false,
      manageUsers: false,
      manageSettings: false,
    },
  },
  categories: [
    {
      id: 'cat-1',
      type: 'component',
      name: 'Space & Satellite',
      slug: 'space-satellite',
      description: 'Orbital and geostationary satellite infrastructure',
      icon: 'satellite',
      order: 1,
      status: 'Active',
    },
    {
      id: 'cat-2',
      type: 'component',
      name: 'Mobile & Core Infrastructure',
      slug: 'mobile-core',
      description: 'RAN towers, core networks and switching centers',
      icon: 'radio',
      order: 2,
      status: 'Active',
    },
    {
      id: 'cat-3',
      type: 'component',
      name: 'Aviation',
      slug: 'aviation',
      description: 'Air traffic control, radar and aircraft links',
      icon: 'plane',
      order: 3,
      status: 'Active',
    },
    {
      id: 'cat-4',
      type: 'component',
      name: 'Maritime',
      slug: 'maritime',
      description: 'Submarine cables, vessels and naval communications',
      icon: 'anchor',
      order: 4,
      status: 'Active',
    },
    {
      id: 'cat-5',
      type: 'component',
      name: 'Network & Connectivity',
      slug: 'network-connectivity',
      description: 'Fiber backbones and microwave relays',
      icon: 'network',
      order: 5,
      status: 'Active',
    },
    {
      id: 'cat-6',
      type: 'component',
      name: 'Data & Cloud Infrastructure',
      slug: 'data-cloud',
      description: 'National data centers and cloud edge nodes',
      icon: 'cloud',
      order: 6,
      status: 'Active',
    },
    {
      id: 'cat-eco-1',
      type: 'ecosystem',
      name: 'Telecommunications',
      slug: 'telecommunications',
      description: 'End-to-end telecom ecosystems',
      icon: 'globe',
      order: 1,
      status: 'Active',
    },
  ],
  tags: [
    {
      id: 'tag-1',
      name: '5G',
      slug: '5g',
      description: 'Fifth-generation wireless technology',
      color: '#2563eb',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      id: 'tag-2',
      name: 'Satellite',
      slug: 'satellite',
      description: 'Space-based communication assets',
      color: '#0284c7',
      createdAt: '2026-12-02T10:00:00Z',
    },
    {
      id: 'tag-3',
      name: 'Backbone',
      slug: 'backbone',
      description: 'High-capacity core transport links',
      color: '#16a34a',
      createdAt: '2026-12-03T10:00:00Z',
    },
  ],
  appearance: {
    primaryColor: '#2563eb',
    secondaryColor: '#0f172a',
    accentColor: '#3b82f6',
    theme: 'light',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 'medium',
    sidebarCollapsed: false,
    tableDensity: 'comfortable',
    defaultView: 'list',
    animationsEnabled: true,
  },
  advanced: {
    maintenanceMode: false,
    sessionTimeout: 60,
    autoSaveDraft: true,
    maxUploadSizeMb: 10,
    allowedFileTypes: 'PNG, JPG, WEBP, SVG, CSV',
    imageQuality: 'high',
    requirePublishConfirm: false,
    requireDeleteConfirm: true,
    allowDraftPreviews: true,
    enablePublishHistory: true,
  },
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      general: { ...DEFAULT_SETTINGS.general, ...(parsed.general || {}) },
      appearance: {
        ...DEFAULT_SETTINGS.appearance,
        ...(parsed.appearance || {}),
      },
      advanced: { ...DEFAULT_SETTINGS.advanced, ...(parsed.advanced || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed to save settings' };
  }
}
