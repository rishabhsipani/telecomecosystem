-- Default Seed Data for Ecosystem Studio

insert into roles (name, permissions) values
  ('Super Admin', '{"view":true,"create":true,"edit":true,"delete":true,"publish":true,"manageUsers":true,"manageSettings":true}'::jsonb),
  ('Admin', '{"view":true,"create":true,"edit":true,"delete":true,"publish":true,"manageUsers":false,"manageSettings":true}'::jsonb),
  ('Editor', '{"view":true,"create":true,"edit":true,"delete":false,"publish":false,"manageUsers":false,"manageSettings":false}'::jsonb),
  ('Viewer', '{"view":true,"create":false,"edit":false,"delete":false,"publish":false,"manageUsers":false,"manageSettings":false}'::jsonb)
on conflict (name) do nothing;

insert into platform_settings (id, general, appearance, advanced) values (
  'default',
  '{
    "platformName": "Ecosystem Studio",
    "platformTagline": "Create, manage and publish interactive ecosystem experiences",
    "platformDescription": "A centralized platform to build, manage and publish interactive ecosystem experiences with components, hotspots and rich media.",
    "defaultLandingPage": "dashboard",
    "itemsPerPage": 10,
    "defaultStatus": "draft",
    "allowPublicView": true
  }'::jsonb,
  '{
    "primaryColor": "#2563eb",
    "secondaryColor": "#0f172a",
    "theme": "light",
    "tableDensity": "comfortable",
    "defaultView": "list",
    "animationsEnabled": true
  }'::jsonb,
  '{
    "maintenanceMode": false,
    "sessionTimeout": 60,
    "autoSaveDraft": true,
    "maxUploadSizeMb": 10,
    "requireDeleteConfirm": true
  }'::jsonb
)
on conflict (id) do nothing;

insert into categories (type, name, slug, description, icon, display_order, status) values
  ('component', 'Space & Satellite', 'space-satellite', 'Orbital and geostationary satellite infrastructure', 'satellite', 1, 'Active'),
  ('component', 'Mobile & Core Infrastructure', 'mobile-core', 'RAN towers, core networks and switching centers', 'radio', 2, 'Active'),
  ('component', 'Aviation', 'aviation', 'Air traffic control, radar and aircraft links', 'plane', 3, 'Active'),
  ('component', 'Maritime', 'maritime', 'Submarine cables, vessels and naval communications', 'anchor', 4, 'Active'),
  ('component', 'Network & Connectivity', 'network-connectivity', 'Fiber backbones and microwave relays', 'network', 5, 'Active'),
  ('component', 'Data & Cloud Infrastructure', 'data-cloud', 'National data centers and cloud edge nodes', 'cloud', 6, 'Active'),
  ('ecosystem', 'Telecommunications', 'telecommunications', 'End-to-end telecom ecosystems', 'globe', 1, 'Active')
on conflict (type, slug) do nothing;

insert into tags (name, slug, description, color) values
  ('5G', '5g', 'Fifth-generation wireless technology', '#2563eb'),
  ('Satellite', 'satellite', 'Space-based communication assets', '#0284c7'),
  ('Backbone', 'backbone', 'High-capacity core transport links', '#16a34a')
on conflict (slug) do nothing;
