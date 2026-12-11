import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../index.js';

function createMockSupabase() {
  const tables = {
    admin_users: [
      {
        id: 'user-admin',
        name: 'Rishabh Sipani',
        email: 'rishabh@ecosystem.studio',
        role_name: 'Super Admin',
        status: 'Active',
        roles: { name: 'Super Admin', permissions: { view: true, create: true, edit: true, delete: true, publish: true, manageUsers: true, manageSettings: true } },
      },
      {
        id: 'user-viewer',
        name: 'Viewer User',
        email: 'viewer@ecosystem.studio',
        role_name: 'Viewer',
        status: 'Active',
        roles: { name: 'Viewer', permissions: { view: true, create: false, edit: false, delete: false, publish: false, manageUsers: false, manageSettings: false } },
      },
    ],
    ecosystems: [
      {
        id: 'eco-1',
        name: 'Telecom Ecosystem',
        description: 'Sample ecosystem',
        image_url: 'https://example.com/map.jpg',
        image_width: 1672,
        image_height: 941,
        status: 'published',
        updated_at: '2026-12-10T00:00:00Z',
      },
    ],
    components: [],
    hotspots: [],
    categories: [],
    tags: [],
    media_assets: [],
    csv_import_history: [],
    platform_settings: [{ id: 'default', general: {}, appearance: {}, advanced: {} }],
    roles: [],
  };

  function makeQuery(table) {
    let filters = [];
    let pendingOp = 'select';
    let payload = null;

    const builder = {
      select() {
        return builder;
      },
      insert(data) {
        pendingOp = 'insert';
        payload = data;
        return builder;
      },
      upsert(data) {
        pendingOp = 'upsert';
        payload = data;
        return builder;
      },
      update(data) {
        pendingOp = 'update';
        payload = data;
        return builder;
      },
      delete() {
        pendingOp = 'delete';
        return builder;
      },
      eq(col, val) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      in(col, vals) {
        filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      order() {
        return builder;
      },
      limit() {
        return builder;
      },
      async single() {
        const res = await builder.then((r) => r);
        const row = Array.isArray(res.data) ? res.data[0] : res.data;
        if (!row) return { data: null, error: { message: 'Not found' } };
        return { data: row, error: null };
      },
      then(resolve) {
        const rows = tables[table] || [];
        if (pendingOp === 'insert') {
          const items = Array.isArray(payload) ? payload : [payload];
          rows.push(...items);
          return resolve({ data: items.length === 1 ? items[0] : items, error: null });
        }
        if (pendingOp === 'upsert') {
          const item = payload;
          const idx = rows.findIndex((r) => r.id === item.id);
          if (idx >= 0) rows[idx] = { ...rows[idx], ...item };
          else rows.push(item);
          return resolve({ data: item, error: null });
        }
        if (pendingOp === 'update') {
          const matched = rows.filter((r) => filters.every((fn) => fn(r)));
          matched.forEach((r) => Object.assign(r, payload));
          return resolve({ data: matched, error: null });
        }
        if (pendingOp === 'delete') {
          tables[table] = rows.filter((r) => !filters.every((fn) => fn(r)));
          return resolve({ data: null, error: null });
        }
        const matched = rows.filter((r) => filters.every((fn) => fn(r)));
        return resolve({ data: matched, error: null, count: matched.length });
      },
    };
    return builder;
  }

  return {
    configured: true,
    bucket: 'ecosystem-media',
    supabasePublic: {
      auth: {
        async signInWithPassword({ email }) {
          if (email === 'rishabh@ecosystem.studio') {
            return {
              data: {
                user: { id: 'user-admin', email },
                session: { access_token: 'admin-token', refresh_token: 'r', expires_at: 9999999999 },
              },
              error: null,
            };
          }
          return { data: null, error: { message: 'Invalid credentials' } };
        },
      },
    },
    supabaseAdmin: {
      auth: {
        async getUser(token) {
          if (token === 'admin-token') {
            return { data: { user: { id: 'user-admin' } }, error: null };
          }
          if (token === 'viewer-token') {
            return { data: { user: { id: 'user-viewer' } }, error: null };
          }
          return { data: null, error: { message: 'Invalid token' } };
        },
      },
      from(table) {
        return makeQuery(table);
      },
    },
  };
}

test('Ecosystem Studio API end-to-end tests', async () => {
  const app = createApp({ clients: createMockSupabase() });
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;

  try {
    // 1. Health check
    const health = await fetch(`${base}/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.supabaseConfigured, true);

    // 2. Auth required
    const unauth = await fetch(`${base}/ecosystems`);
    assert.equal(unauth.status, 401);

    // 3. RBAC blocks Viewer from creating ecosystem
    const viewerCreate = await fetch(`${base}/ecosystems`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer viewer-token',
      },
      body: JSON.stringify({ name: 'Blocked Eco' }),
    });
    assert.equal(viewerCreate.status, 403);

    // 4. Super Admin can create, draft, publish, and view public ecosystem
    const created = await fetch(`${base}/ecosystems`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ id: 'eco-test', name: 'Test 5G Eco', status: 'draft' }),
    });
    assert.equal(created.status, 201);

    // Draft ecosystem is not publicly accessible
    const pubDraft = await fetch(`${base}/ecosystems/public/eco-test`);
    assert.equal(pubDraft.status, 404);

    // Publish it
    const pubRes = await fetch(`${base}/ecosystems/eco-test/publish`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-token' },
    });
    assert.equal(pubRes.status, 200);

    const pubLive = await fetch(`${base}/ecosystems/public/eco-test`);
    assert.equal(pubLive.status, 200);

    // 5. Hotspot coordinate validation (0-100)
    const badHotspot = await fetch(`${base}/hotspots`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ ecosystem_id: 'eco-test', component_id: 'c1', x: 150, y: 20 }),
    });
    assert.equal(badHotspot.status, 400);

    const goodHotspot = await fetch(`${base}/hotspots`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ ecosystem_id: 'eco-test', component_id: 'c1', x: 42.5, y: 63.1 }),
    });
    assert.equal(goodHotspot.status, 201);

    // 6. CSV validation & duplicate detection
    const csvVal = await fetch(`${base}/csv/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({
        rows: [
          { ecosystem_id: 'eco-1', component_id: 'c1', hotspot_x: '20', hotspot_y: '30' },
          { ecosystem_id: 'eco-1', component_id: 'c1', hotspot_x: '25', hotspot_y: '35' },
        ],
      }),
    }).then((r) => r.json());
    assert.equal(csvVal.validCount, 1);
    assert.equal(csvVal.errorCount, 1);
  } finally {
    server.close();
  }
});
