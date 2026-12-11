import React, { useState, useRef, useMemo } from 'react';
import {
  Layers,
  Blocks,
  CheckCircle2,
  FileEdit,
  Plus,
  Search,
  Eye,
  Pencil,
  MoreHorizontal,
  Upload,
  Images,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { Button, Card, Badge, PageHeader, Dialog } from './ui';

export default function AdminDashboard({
  store,
  onCreateEcosystem,
  onEditEcosystem,
  onPreviewEcosystem,
  onDeleteEcosystem,
  onOpenCsvImport,
  onOpenMedia,
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageData, setImageData] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imageDims, setImageDims] = useState({ width: 1672, height: 941 });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [openMenuId, setOpenMenuId] = useState(null);
  const fileInputRef = useRef(null);

  const totalEcosystems = store.ecosystems.length;
  const totalComponents = store.components.length;
  const publishedComponents = store.components.filter(
    (c) => c.visible !== false
  ).length;
  const draftComponents = store.components.filter(
    (c) => c.visible === false
  ).length;

  const sortedEcosystems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...store.ecosystems]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .filter((eco) => {
        const ecoStatus = eco.status === 'draft' ? 'draft' : 'published';
        const matchesStatus =
          statusFilter === 'ALL' || ecoStatus === statusFilter;
        const matchesQuery =
          !q ||
          eco.name.toLowerCase().includes(q) ||
          (eco.description || '').toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      });
  }, [store.ecosystems, search, statusFilter]);

  const recentActivity = useMemo(() => {
    const items = [];
    const latestComp = store.components[store.components.length - 1];
    if (latestComp) {
      items.push({
        id: 'act-comp',
        tone: 'green',
        Icon: Plus,
        text: `Component "${latestComp.title}" configured`,
        time: '10 minutes ago',
      });
    }
    const latestEco = sortedEcosystems[0];
    if (latestEco) {
      items.push({
        id: 'act-eco',
        tone: 'blue',
        Icon: Pencil,
        text: `"${latestEco.name}" updated`,
        time: '32 minutes ago',
      });
    }
    items.push({
      id: 'act-csv',
      tone: 'blue',
      Icon: Upload,
      text: `Normalized store synced (${totalComponents} components)`,
      time: '2 hours ago',
    });
    if (latestEco) {
      items.push({
        id: 'act-pub',
        tone: 'green',
        Icon: CheckCircle2,
        text: `"${latestEco.name}" published`,
        time: '5 hours ago',
      });
    }
    return items;
  }, [store.components, sortedEcosystems, totalComponents]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    setFormError('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const img = new Image();
        img.onload = () => {
          setImageDims({
            width: img.naturalWidth || 1672,
            height: img.naturalHeight || 941,
          });
          setImageData(result);
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Ecosystem name is required.');
      return;
    }
    if (!imageData) {
      setFormError('Please upload an ecosystem base image.');
      return;
    }
    setCreating(true);
    setFormError('');
    try {
      await onCreateEcosystem({
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageData,
        imageFile,
        imageWidth: imageDims.width,
        imageHeight: imageDims.height,
      });
      setShowCreate(false);
      setName('');
      setDescription('');
      setImageData('');
      setImageFile(null);
      setFormError('');
    } catch (err) {
      setFormError(err?.message || 'Failed to create ecosystem.');
    } finally {
      setCreating(false);
    }
  };

  const firstEcoId = store.ecosystems[0]?.id;

  return (
    <div className="admin-page">
      <PageHeader
        title="Ecosystem Overview"
        description="Create, manage and publish interactive ecosystem experiences"
        actions={
          <Button variant="primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} strokeWidth={2} />
            <span>Create New Ecosystem</span>
          </Button>
        }
      />

      {/* 4 Equal-Height Statistics Cards in 1 Row */}
      <section className="overview-stats-grid">
        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon blue">
              <Layers size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="success">Active</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{totalEcosystems}</div>
            <div className="overview-stat-label">Total Ecosystems</div>
          </div>
        </div>

        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon slate">
              <Blocks size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="default">Total</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{totalComponents}</div>
            <div className="overview-stat-label">Total Components</div>
          </div>
        </div>

        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon green">
              <CheckCircle2 size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="success">Live</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{publishedComponents}</div>
            <div className="overview-stat-label">Published</div>
          </div>
        </div>

        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon amber">
              <FileEdit size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="warning">Draft</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{draftComponents}</div>
            <div className="overview-stat-label">Draft</div>
          </div>
        </div>
      </section>

      {/* Structured 2-Column Content */}
      <div className="overview-grid">
        {/* Left: Recent Ecosystems */}
        <Card>
          <div className="overview-card-header">
            <h2 className="overview-card-title">Recent Ecosystems</h2>
            <div className="admin-toolbar-group">
              <div className="admin-search-wrap">
                <Search size={14} className="admin-search-icon" />
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search ecosystems..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="admin-select-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ecosystem</th>
                  <th>Components</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                  <th style={{ width: 112 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedEcosystems.map((eco) => {
                  const compCount = store.components.filter(
                    (c) => c.ecosystemId === eco.id
                  ).length;
                  const isPublished = eco.status !== 'draft';
                  const updatedStr = eco.updatedAt
                    ? new Date(eco.updatedAt).toLocaleString(undefined, {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—';

                  return (
                    <tr
                      key={eco.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onEditEcosystem(eco.id)}
                    >
                      <td>
                        <div className="overview-eco-cell">
                          <img
                            src={eco.imageUrl}
                            alt={eco.name}
                            className="overview-eco-thumb"
                          />
                          <div>
                            <p className="overview-eco-name">{eco.name}</p>
                            <p className="overview-eco-desc">
                              {eco.description || 'No description'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{compCount}</td>
                      <td>
                        <Badge variant={isPublished ? 'success' : 'warning'}>
                          {isPublished ? 'Published' : 'Draft'}
                        </Badge>
                      </td>
                      <td style={{ color: '#64748b', fontSize: 12.5 }}>
                        {updatedStr}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="admin-row-actions">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onPreviewEcosystem(eco.id)}
                            title="Preview ecosystem"
                          >
                            <Eye size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onEditEcosystem(eco.id)}
                            title="Edit ecosystem"
                          >
                            <Pencil size={15} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setOpenMenuId((cur) =>
                                cur === eco.id ? null : eco.id
                              )
                            }
                            title="More actions"
                          >
                            <MoreHorizontal size={15} />
                          </Button>
                          {openMenuId === eco.id && (
                            <div className="admin-dropdown-menu">
                              <Button
                                variant="ghost"
                                size="sm"
                                style={{ color: '#dc2626' }}
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onDeleteEcosystem(eco.id);
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {sortedEcosystems.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        textAlign: 'center',
                        padding: 28,
                        color: '#64748b',
                      }}
                    >
                      No ecosystems match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Right: Quick Actions + Recent Activity */}
        <aside className="overview-right-col">
          <Card>
            <div className="overview-card-header">
              <h2 className="overview-card-title">Quick Actions</h2>
            </div>
            <div className="overview-quick-grid">
              <button
                type="button"
                className="overview-quick-tile"
                onClick={() => setShowCreate(true)}
              >
                <span className="overview-quick-icon">
                  <Plus size={16} />
                </span>
                <span>Create Ecosystem</span>
              </button>
              <button
                type="button"
                className="overview-quick-tile"
                onClick={() => onOpenCsvImport?.()}
              >
                <span className="overview-quick-icon">
                  <Upload size={16} />
                </span>
                <span>Import CSV</span>
              </button>
              <button
                type="button"
                className="overview-quick-tile"
                onClick={() => onOpenMedia?.()}
              >
                <span className="overview-quick-icon">
                  <Images size={16} />
                </span>
                <span>Upload Media</span>
              </button>
              <button
                type="button"
                className="overview-quick-tile"
                onClick={() => firstEcoId && onPreviewEcosystem(firstEcoId)}
              >
                <span className="overview-quick-icon">
                  <Eye size={16} />
                </span>
                <span>Live Preview</span>
              </button>
            </div>
          </Card>

          <Card>
            <div className="overview-card-header">
              <h2 className="overview-card-title">Recent Activity</h2>
              {firstEcoId && (
                <Button
                  variant="ghost"
                  size="sm"
                  style={{ color: '#2563eb' }}
                  onClick={() => onEditEcosystem(firstEcoId)}
                >
                  <span>Open Editor</span>
                  <ArrowRight size={14} />
                </Button>
              )}
            </div>
            <div className="overview-activity-list">
              {recentActivity.map((act) => {
                const IconComp = act.Icon;
                return (
                  <div key={act.id} className="overview-activity-item">
                    <div className={`overview-activity-dot ${act.tone}`}>
                      <IconComp size={14} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="overview-activity-text">{act.text}</p>
                      <p className="overview-activity-time">{act.time}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </aside>
      </div>

      {/* Create New Ecosystem Dialog */}
      {showCreate && (
        <Dialog
          title="Create New Ecosystem"
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="create-eco-form"
                variant="primary"
                disabled={creating}
              >
                {creating ? 'Creating...' : 'Create & Open Mapper'}
              </Button>
            </>
          }
        >
          <form id="create-eco-form" onSubmit={handleCreateSubmit}>
            {formError && (
              <div className="admin-error-banner">{formError}</div>
            )}
            <div className="admin-field">
              <label className="admin-label">Ecosystem Name *</label>
              <input
                type="text"
                className="admin-input"
                placeholder="e.g., Smart Grid Infrastructure"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label className="admin-label">Description</label>
              <textarea
                className="admin-textarea"
                placeholder="Short overview of this ecosystem..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="admin-field">
              <label className="admin-label">
                Base Ecosystem Image (PNG, JPG, WEBP) *
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <div
                style={{
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: 10,
                  padding: 18,
                  textAlign: 'center',
                  background: '#f8fafc',
                }}
              >
                {imageData ? (
                  <div>
                    <img
                      src={imageData}
                      alt="Preview"
                      style={{
                        maxHeight: 180,
                        maxWidth: '100%',
                        borderRadius: 8,
                        marginBottom: 8,
                      }}
                    />
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {imageDims.width} x {imageDims.height}px
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      style={{ marginTop: 8 }}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Change Image
                    </Button>
                  </div>
                ) : (
                  <div>
                    <p
                      style={{
                        margin: '0 0 10px',
                        fontSize: 13,
                        color: '#64748b',
                      }}
                    >
                      Upload any ecosystem illustration or diagram to map
                      hotspots on.
                    </p>
                    <Button
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={15} />
                      <span>Choose Image File</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
