import React, { useState, useRef } from 'react';
import {
  Settings,
  Users,
  Layers,
  Tag,
  FileSpreadsheet,
  Palette,
  Wrench,
  Upload,
  Eye,
  Plus,
  Trash2,
  Download,
  Search,
} from 'lucide-react';
import { DEFAULT_SETTINGS } from './settingsStore';
import { uid } from './ecosystemStore';
import { Button, Card, Badge, Switch, PageHeader } from './ui';

const NAV_ITEMS = [
  {
    id: 'general',
    Icon: Settings,
    title: 'General Settings',
    sub: 'Platform details and basic configurations',
  },
  {
    id: 'users',
    Icon: Users,
    title: 'Users & Access',
    sub: 'Manage users, roles and permissions',
  },
  {
    id: 'categories',
    Icon: Layers,
    title: 'Categories',
    sub: 'Manage ecosystem and component categories',
  },
  {
    id: 'tags',
    Icon: Tag,
    title: 'Tags',
    sub: 'Create and manage tags',
  },
  {
    id: 'import-export',
    Icon: FileSpreadsheet,
    title: 'Import & Export',
    sub: 'Data import, export and backups',
  },
  {
    id: 'appearance',
    Icon: Palette,
    title: 'Appearance',
    sub: 'Customize branding and theme',
  },
  {
    id: 'advanced',
    Icon: Wrench,
    title: 'Advanced',
    sub: 'System and developer settings',
  },
];

export default function SettingsPage({
  settings,
  store,
  onSaveSettings,
  onRestoreBackup,
  onResetDemoData,
  onOpenCsvImport,
  onShowToast,
}) {
  const [section, setSection] = useState('general');
  const [draft, setDraft] = useState(() => settings);
  const [dirty, setDirty] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Editor');

  const [catType, setCatType] = useState('component');
  const [catSearch, setCatSearch] = useState('');
  const [newCatName, setNewCatName] = useState('');

  const [tagSearch, setTagSearch] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#2563eb');

  const logoRef = useRef(null);
  const restoreRef = useRef(null);

  const updateDraft = (updater) => {
    setDraft((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    setDirty(true);
  };

  const handleSectionSwitch = (nextId) => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) {
      return;
    }
    setDraft(settings);
    setDirty(false);
    setSection(nextId);
  };

  const handleSave = () => {
    if (!draft.general.platformName.trim()) {
      onShowToast('Platform Name is required', 'error');
      return;
    }
    onSaveSettings(draft);
    setDirty(false);
  };

  const handleCancel = () => {
    setDraft(settings);
    setDirty(false);
    onShowToast('Changes discarded', 'success');
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Reset all settings to their default values?')) return;
    setDraft(DEFAULT_SETTINGS);
    onSaveSettings(DEFAULT_SETTINGS);
    setDirty(false);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraft((d) => ({
          ...d,
          general: { ...d.general, logoUrl: reader.result },
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadJson = (data, filename) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${filename}`, 'success');
  };

  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.ecosystems || !parsed.components) {
          onShowToast('Invalid backup JSON structure', 'error');
          return;
        }
        if (
          window.confirm(
            'Restore this backup? Existing ecosystems and components will be replaced.'
          )
        ) {
          onRestoreBackup(parsed);
        }
      } catch {
        onShowToast('Could not parse JSON backup file', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === section);

  return (
    <div className="admin-page">
      <PageHeader
        title="Settings"
        description="Manage your platform preferences, users and system configuration"
      />

      <div className="settings-layout">
        {/* Left Settings Navigation */}
        <aside className="settings-nav-card">
          {NAV_ITEMS.map((item) => {
            const NavIcon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`settings-nav-item ${
                  section === item.id ? 'active' : ''
                }`}
                onClick={() => handleSectionSwitch(item.id)}
              >
                <span className="settings-nav-icon">
                  <NavIcon size={16} strokeWidth={1.75} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="settings-nav-title">{item.title}</div>
                  <div className="settings-nav-sub">{item.sub}</div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Configuration Workspace */}
        <Card>
          <div className="settings-content-header">
            <div>
              <h2 className="settings-section-title">{activeNav?.title}</h2>
              <p className="settings-section-sub">{activeNav?.sub}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Button
                variant="secondary"
                onClick={handleCancel}
                disabled={!dirty}
              >
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave}>
                Save Changes
              </Button>
            </div>
          </div>

          <div className="settings-content-body">
            {section === 'general' && (
              <div>
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label className="admin-label">Platform Name *</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={draft.general.platformName}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: { ...d.general, platformName: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Platform Tagline</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={draft.general.platformTagline}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: {
                            ...d.general,
                            platformTagline: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="admin-row-2">
                  <div className="admin-field">
                    <label className="admin-label">Platform Description</label>
                    <textarea
                      className="admin-textarea"
                      value={draft.general.platformDescription}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: {
                            ...d.general,
                            platformDescription: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Platform Logo</label>
                    <div
                      className="settings-logo-box"
                      onClick={() => logoRef.current?.click()}
                    >
                      {draft.general.logoUrl ? (
                        <img
                          src={draft.general.logoUrl}
                          alt="Logo"
                          style={{ height: 42, borderRadius: 8 }}
                        />
                      ) : (
                        <div className="studio-brand-icon">
                          <Layers size={18} />
                        </div>
                      )}
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 13,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Upload size={14} />
                          <span>Upload Logo</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>
                          PNG, JPG or SVG (max 2 MB)
                        </div>
                      </div>
                    </div>
                    <input
                      ref={logoRef}
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      style={{ display: 'none' }}
                      onChange={handleLogoUpload}
                    />
                  </div>
                </div>

                <div className="admin-row-3">
                  <div className="admin-field">
                    <label className="admin-label">Default View</label>
                    <select
                      className="admin-select"
                      value={draft.general.defaultLandingPage}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: {
                            ...d.general,
                            defaultLandingPage: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="dashboard">Overview</option>
                      <option value="editor">Ecosystems</option>
                      <option value="components">Components</option>
                    </select>
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Items Per Page</label>
                    <select
                      className="admin-select"
                      value={draft.general.itemsPerPage}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: {
                            ...d.general,
                            itemsPerPage: Number(e.target.value),
                          },
                        }))
                      }
                    >
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Default Status</label>
                    <select
                      className="admin-select"
                      value={draft.general.defaultStatus}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          general: {
                            ...d.general,
                            defaultStatus: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                </div>

                <div className="settings-visibility-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="overview-stat-icon blue">
                      <Eye size={17} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                        Platform Visibility
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        Control who can access your platform
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={draft.general.allowPublicView}
                    onChange={(val) =>
                      updateDraft((d) => ({
                        ...d,
                        general: { ...d.general, allowPublicView: val },
                      }))
                    }
                    label="Allow Public View"
                    description="Published ecosystems visible in read-only mode"
                  />
                </div>

                <div style={{ marginTop: 18 }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetDefaults}
                  >
                    Reset to Defaults
                  </Button>
                </div>
              </div>
            )}

            {section === 'users' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 14.5 }}>Team Members</h3>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setInviteOpen((v) => !v)}
                  >
                    <Plus size={14} />
                    <span>Invite New User</span>
                  </Button>
                </div>

                {inviteOpen && (
                  <div className="settings-inline-form">
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Full name"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                    />
                    <input
                      type="email"
                      className="admin-input"
                      placeholder="Email address"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                    <select
                      className="admin-select-sm"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                    >
                      {Object.keys(draft.roles).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        if (!inviteName.trim() || !inviteEmail.trim()) return;
                        updateDraft((d) => ({
                          ...d,
                          users: [
                            ...d.users,
                            {
                              id: uid('usr'),
                              name: inviteName.trim(),
                              email: inviteEmail.trim(),
                              role: inviteRole,
                              status: 'Active',
                              lastActive: 'Invited',
                            },
                          ],
                        }));
                        setInviteName('');
                        setInviteEmail('');
                        setInviteOpen(false);
                      }}
                    >
                      Send Invite
                    </Button>
                  </div>
                )}

                <div className="admin-table-wrap" style={{ marginBottom: 22 }}>
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Last Active</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draft.users.map((u) => (
                        <tr key={u.id}>
                          <td style={{ fontWeight: 600 }}>{u.name}</td>
                          <td style={{ color: '#475569' }}>{u.email}</td>
                          <td>
                            <select
                              className="admin-select-sm"
                              value={u.role}
                              onChange={(e) =>
                                updateDraft((d) => ({
                                  ...d,
                                  users: d.users.map((x) =>
                                    x.id === u.id
                                      ? { ...x, role: e.target.value }
                                      : x
                                  ),
                                }))
                              }
                            >
                              {Object.keys(draft.roles).map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <Badge
                              variant={
                                u.status === 'Active' ? 'success' : 'warning'
                              }
                            >
                              {u.status}
                            </Badge>
                          </td>
                          <td style={{ color: '#64748b', fontSize: 12 }}>
                            {u.lastActive}
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateDraft((d) => ({
                                    ...d,
                                    users: d.users.map((x) =>
                                      x.id === u.id
                                        ? {
                                            ...x,
                                            status:
                                              x.status === 'Active'
                                                ? 'Inactive'
                                                : 'Active',
                                          }
                                        : x
                                    ),
                                  }))
                                }
                              >
                                {u.status === 'Active'
                                  ? 'Deactivate'
                                  : 'Activate'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                style={{ color: '#dc2626' }}
                                onClick={() => {
                                  if (
                                    window.confirm(`Remove user "${u.name}"?`)
                                  ) {
                                    updateDraft((d) => ({
                                      ...d,
                                      users: d.users.filter(
                                        (x) => x.id !== u.id
                                      ),
                                    }));
                                  }
                                }}
                                title="Remove user"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3 style={{ margin: '0 0 10px', fontSize: 14.5 }}>
                  Role Permissions Matrix
                </h3>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Role</th>
                        <th>View</th>
                        <th>Create</th>
                        <th>Edit</th>
                        <th>Delete</th>
                        <th>Publish</th>
                        <th>Users</th>
                        <th>Settings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(draft.roles).map(([roleName, perms]) => (
                        <tr key={roleName}>
                          <td style={{ fontWeight: 600 }}>{roleName}</td>
                          {[
                            'view',
                            'create',
                            'edit',
                            'delete',
                            'publish',
                            'manageUsers',
                            'manageSettings',
                          ].map((permKey) => (
                            <td key={permKey}>
                              <input
                                type="checkbox"
                                checked={!!perms[permKey]}
                                onChange={(e) =>
                                  updateDraft((d) => ({
                                    ...d,
                                    roles: {
                                      ...d.roles,
                                      [roleName]: {
                                        ...d.roles[roleName],
                                        [permKey]: e.target.checked,
                                      },
                                    },
                                  }))
                                }
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {section === 'categories' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 14,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                      variant={catType === 'component' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setCatType('component')}
                    >
                      Component Categories
                    </Button>
                    <Button
                      variant={catType === 'ecosystem' ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setCatType('ecosystem')}
                    >
                      Ecosystem Categories
                    </Button>
                  </div>
                  <div className="admin-search-wrap">
                    <Search size={14} className="admin-search-icon" />
                    <input
                      type="search"
                      className="admin-search-input"
                      placeholder="Search categories..."
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="settings-inline-form">
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="New category name..."
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (!newCatName.trim()) return;
                      const slug = newCatName
                        .trim()
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-');
                      updateDraft((d) => ({
                        ...d,
                        categories: [
                          ...d.categories,
                          {
                            id: uid('cat'),
                            type: catType,
                            name: newCatName.trim(),
                            slug,
                            description: '',
                            icon: 'layers',
                            order: d.categories.length + 1,
                            status: 'Active',
                          },
                        ],
                      }));
                      setNewCatName('');
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Category</span>
                  </Button>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Slug</th>
                        <th>Records</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draft.categories
                        .filter(
                          (c) =>
                            c.type === catType &&
                            (!catSearch.trim() ||
                              c.name
                                .toLowerCase()
                                .includes(catSearch.trim().toLowerCase()))
                        )
                        .map((cat) => {
                          const usageCount = store.components.filter(
                            (comp) => comp.category === cat.name
                          ).length;
                          return (
                            <tr key={cat.id}>
                              <td style={{ fontWeight: 600 }}>{cat.name}</td>
                              <td style={{ color: '#64748b' }}>{cat.slug}</td>
                              <td>{usageCount}</td>
                              <td>
                                <Badge
                                  variant={
                                    cat.status === 'Active'
                                      ? 'success'
                                      : 'warning'
                                  }
                                >
                                  {cat.status}
                                </Badge>
                              </td>
                              <td>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  style={{ color: '#dc2626' }}
                                  onClick={() => {
                                    if (usageCount > 0) {
                                      onShowToast(
                                        `Cannot delete "${cat.name}" — used by ${usageCount} component(s)`,
                                        'error'
                                      );
                                      return;
                                    }
                                    if (
                                      window.confirm(
                                        `Delete category "${cat.name}"?`
                                      )
                                    ) {
                                      updateDraft((d) => ({
                                        ...d,
                                        categories: d.categories.filter(
                                          (x) => x.id !== cat.id
                                        ),
                                      }));
                                    }
                                  }}
                                  title="Delete category"
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {section === 'tags' && (
              <div>
                <div className="settings-inline-form">
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="New tag name..."
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                  />
                  <input
                    type="color"
                    value={newTagColor}
                    onChange={(e) => setNewTagColor(e.target.value)}
                    style={{ width: 42, height: 38, border: 'none', padding: 0 }}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      if (!newTagName.trim()) return;
                      updateDraft((d) => ({
                        ...d,
                        tags: [
                          ...d.tags,
                          {
                            id: uid('tag'),
                            name: newTagName.trim(),
                            slug: newTagName
                              .trim()
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, '-'),
                            description: '',
                            color: newTagColor,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }));
                      setNewTagName('');
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Tag</span>
                  </Button>
                  <div className="admin-search-wrap">
                    <Search size={14} className="admin-search-icon" />
                    <input
                      type="search"
                      className="admin-search-input"
                      placeholder="Search tags..."
                      value={tagSearch}
                      onChange={(e) => setTagSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Tag</th>
                        <th>Slug</th>
                        <th>Color</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {draft.tags
                        .filter(
                          (t) =>
                            !tagSearch.trim() ||
                            t.name
                              .toLowerCase()
                              .includes(tagSearch.trim().toLowerCase())
                        )
                        .map((tag) => (
                          <tr key={tag.id}>
                            <td>
                              <span
                                className="ui-badge"
                                style={{
                                  background: `${tag.color}20`,
                                  color: tag.color,
                                }}
                              >
                                {tag.name}
                              </span>
                            </td>
                            <td style={{ color: '#64748b' }}>{tag.slug}</td>
                            <td>{tag.color}</td>
                            <td>
                              <Button
                                variant="ghost"
                                size="icon"
                                style={{ color: '#dc2626' }}
                                onClick={() => {
                                  if (
                                    window.confirm(`Delete tag "${tag.name}"?`)
                                  ) {
                                    updateDraft((d) => ({
                                      ...d,
                                      tags: d.tags.filter(
                                        (x) => x.id !== tag.id
                                      ),
                                    }));
                                  }
                                }}
                              >
                                <Trash2 size={14} />
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {section === 'import-export' && (
              <div>
                <h3 style={{ margin: '0 0 12px', fontSize: 14.5 }}>
                  Export Platform Data
                </h3>
                <div className="settings-export-grid">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      downloadJson(store.ecosystems, 'ecosystems.json')
                    }
                  >
                    <Download size={14} />
                    <span>Export Ecosystems (JSON)</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      downloadJson(store.components, 'components.json')
                    }
                  >
                    <Download size={14} />
                    <span>Export Components (JSON)</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      downloadJson(
                        {
                          categories: draft.categories,
                          tags: draft.tags,
                        },
                        'categories_tags.json'
                      )
                    }
                  >
                    <Download size={14} />
                    <span>Export Categories & Tags</span>
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() =>
                      downloadJson(
                        { ...store, settings: draft },
                        'ecosystem_studio_backup.json'
                      )
                    }
                  >
                    <Download size={14} />
                    <span>Full Platform Backup</span>
                  </Button>
                </div>

                <h3 style={{ margin: '22px 0 12px', fontSize: 14.5 }}>
                  Import & Restore
                </h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <Button variant="secondary" onClick={onOpenCsvImport}>
                    <Upload size={14} />
                    <span>Open CSV Import Wizard</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => restoreRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>Restore JSON Backup</span>
                  </Button>
                  <input
                    ref={restoreRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={handleRestoreFile}
                  />
                </div>
              </div>
            )}

            {section === 'appearance' && (
              <div>
                <div className="admin-row-3">
                  <div className="admin-field">
                    <label className="admin-label">Primary Brand Color</label>
                    <input
                      type="color"
                      className="admin-input"
                      style={{ height: 38, padding: 4 }}
                      value={draft.appearance.primaryColor}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          appearance: {
                            ...d.appearance,
                            primaryColor: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Theme Preference</label>
                    <select
                      className="admin-select"
                      value={draft.appearance.theme}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          appearance: {
                            ...d.appearance,
                            theme: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="light">Light Theme</option>
                      <option value="dark">Dark Theme</option>
                      <option value="system">System Default</option>
                    </select>
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Table Density</label>
                    <select
                      className="admin-select"
                      value={draft.appearance.tableDensity}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          appearance: {
                            ...d.appearance,
                            tableDensity: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="comfortable">Comfortable</option>
                      <option value="compact">Compact</option>
                    </select>
                  </div>
                </div>

                <div className="settings-visibility-box" style={{ marginTop: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                      Live Branding Preview
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {draft.general.platformName} •{' '}
                      {draft.appearance.primaryColor}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ui-btn"
                    style={{
                      background: draft.appearance.primaryColor,
                      color: '#ffffff',
                    }}
                  >
                    Sample Primary Button
                  </button>
                </div>
              </div>
            )}

            {section === 'advanced' && (
              <div>
                <div className="admin-row-2">
                  <div className="admin-field">
                    <label className="admin-label">
                      Session Timeout (minutes)
                    </label>
                    <input
                      type="number"
                      className="admin-input"
                      value={draft.advanced.sessionTimeout}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          advanced: {
                            ...d.advanced,
                            sessionTimeout: Number(e.target.value) || 30,
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">
                      Max Upload File Size (MB)
                    </label>
                    <input
                      type="number"
                      className="admin-input"
                      value={draft.advanced.maxUploadSizeMb}
                      onChange={(e) =>
                        updateDraft((d) => ({
                          ...d,
                          advanced: {
                            ...d.advanced,
                            maxUploadSizeMb: Number(e.target.value) || 10,
                          },
                        }))
                      }
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    marginBottom: 22,
                  }}
                >
                  <Switch
                    checked={draft.advanced.maintenanceMode}
                    onChange={(val) =>
                      updateDraft((d) => ({
                        ...d,
                        advanced: { ...d.advanced, maintenanceMode: val },
                      }))
                    }
                    label="Enable Maintenance Mode"
                    description="Temporarily disable public access during updates"
                  />
                  <Switch
                    checked={draft.advanced.requireDeleteConfirm}
                    onChange={(val) =>
                      updateDraft((d) => ({
                        ...d,
                        advanced: { ...d.advanced, requireDeleteConfirm: val },
                      }))
                    }
                    label="Require Delete Confirmation"
                    description="Show confirmation dialog before deleting records"
                  />
                </div>

                <div className="settings-danger-zone">
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 13.5,
                        color: '#991b1b',
                      }}
                    >
                      Reset Demo / Sample Data
                    </div>
                    <div style={{ fontSize: 12, color: '#b91c1c' }}>
                      Restore the initial 16 Telecom Ecosystem components
                    </div>
                  </div>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => {
                      if (
                        window.confirm(
                          'Reset all ecosystem data to the initial demo dataset?'
                        )
                      ) {
                        onResetDemoData();
                      }
                    }}
                  >
                    Reset Demo Data
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
