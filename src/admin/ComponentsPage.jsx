import React, { useState, useMemo, useRef } from 'react';
import {
  Blocks,
  CheckCircle2,
  FileEdit,
  FolderKanban,
  Plus,
  Upload,
  Search,
  LayoutGrid,
  List,
  Eye,
  Pencil,
  MoreHorizontal,
  Trash2,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import CsvImportModal from './CsvImportModal';
import { Button, Card, Badge, PageHeader, Dialog } from './ui';

export default function ComponentsPage({
  store,
  settings,
  onAddComponent,
  onUpdateComponent,
  onDeleteComponent,
  onBulkUpdateComponents,
  onBulkDeleteComponents,
  onOpenInEditor,
  onPreviewEcosystem,
  onImportCsv,
}) {
  const pageSize = settings?.general?.itemsPerPage || 10;
  const [tab, setTab] = useState('all'); // 'all' | 'published' | 'draft'
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [ecosystemFilter, setEcosystemFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState(
    () => settings?.appearance?.defaultView || 'list'
  ); // 'list' | 'grid'
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(
    () => store.components[0]?.id || null
  );
  const [checkedIds, setCheckedIds] = useState(() => new Set());
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [editingModalComp, setEditingModalComp] = useState(null); // null | 'new' | component
  const [openMenuId, setOpenMenuId] = useState(null);

  const ecosystemMap = useMemo(() => {
    const map = new Map();
    store.ecosystems.forEach((e) => map.set(e.id, e));
    return map;
  }, [store.ecosystems]);

  const categories = useMemo(() => {
    const set = new Set();
    (settings?.categories || [])
      .filter((c) => c.type === 'component' && c.status === 'Active')
      .forEach((c) => set.add(c.name));
    store.components.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [store.components, settings?.categories]);

  const stats = useMemo(() => {
    const total = store.components.length;
    const published = store.components.filter((c) => c.visible !== false).length;
    const draft = total - published;
    return { total, published, draft, categoriesCount: categories.length };
  }, [store.components, categories.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.components.filter((c) => {
      const isPub = c.visible !== false;
      if (tab === 'published' && !isPub) return false;
      if (tab === 'draft' && isPub) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) {
        return false;
      }
      const linked = c.linkedEcosystemIds?.length
        ? c.linkedEcosystemIds
        : [c.ecosystemId];
      if (ecosystemFilter !== 'ALL' && !linked.includes(ecosystemFilter)) {
        return false;
      }
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !(c.category || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [store.components, tab, categoryFilter, ecosystemFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const selectedComp =
    store.components.find((c) => c.id === selectedId) || paginated[0] || null;

  const toggleCheck = (id, e) => {
    e.stopPropagation();
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    const allChecked =
      paginated.length > 0 && paginated.every((c) => checkedIds.has(c.id));
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        paginated.forEach((c) => next.delete(c.id));
      } else {
        paginated.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const getLinkedCount = (comp) => {
    const ids = comp.linkedEcosystemIds?.length
      ? comp.linkedEcosystemIds
      : comp.ecosystemId
        ? [comp.ecosystemId]
        : [];
    return ids.length;
  };

  const formatUpdated = (comp) => {
    const eco = ecosystemMap.get(comp.ecosystemId);
    const iso = comp.updatedAt || eco?.updatedAt;
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const defaultEcoId = store.ecosystems[0]?.id || '';

  return (
    <div className="admin-page">
      <PageHeader
        title="Components"
        description="Manage all components used across your ecosystems"
        actions={
          <>
            <Button variant="secondary" onClick={() => setShowCsvModal(true)}>
              <Upload size={15} />
              <span>Import CSV</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => setEditingModalComp('new')}
            >
              <Plus size={16} />
              <span>Add Component</span>
            </Button>
          </>
        }
      />

      {/* 4 Statistics Cards */}
      <section className="overview-stats-grid">
        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon blue">
              <Blocks size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="default">Total</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{stats.total}</div>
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
            <div className="overview-stat-num">{stats.published}</div>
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
            <div className="overview-stat-num">{stats.draft}</div>
            <div className="overview-stat-label">Draft</div>
          </div>
        </div>

        <div className="overview-stat-card">
          <div className="overview-stat-top">
            <div className="overview-stat-icon slate">
              <FolderKanban size={18} strokeWidth={1.75} />
            </div>
            <Badge variant="primary">Groups</Badge>
          </div>
          <div>
            <div className="overview-stat-num">{stats.categoriesCount}</div>
            <div className="overview-stat-label">Categories</div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="comp-tabs-bar">
        <div className="admin-tabs">
          <button
            type="button"
            className={`admin-tab ${tab === 'all' ? 'active' : ''}`}
            onClick={() => {
              setTab('all');
              setPage(1);
            }}
          >
            All Components ({stats.total})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === 'published' ? 'active' : ''}`}
            onClick={() => {
              setTab('published');
              setPage(1);
            }}
          >
            Published ({stats.published})
          </button>
          <button
            type="button"
            className={`admin-tab ${tab === 'draft' ? 'active' : ''}`}
            onClick={() => {
              setTab('draft');
              setPage(1);
            }}
          >
            Draft ({stats.draft})
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace: Table/Grid + Right Details Panel */}
      <div className="comp-workspace-grid">
        <Card>
          <div className="admin-table-toolbar">
            <div className="admin-toolbar-group">
              <div className="admin-search-wrap">
                <Search size={14} className="admin-search-icon" />
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search components..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <select
                className="admin-select-sm"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                className="admin-select-sm"
                value={ecosystemFilter}
                onChange={(e) => {
                  setEcosystemFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">All Ecosystems</option>
                {store.ecosystems.map((eco) => (
                  <option key={eco.id} value={eco.id}>
                    {eco.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-toolbar-group">
              {checkedIds.size > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    {checkedIds.size} selected
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onBulkUpdateComponents(Array.from(checkedIds), {
                        visible: true,
                      });
                      setCheckedIds(new Set());
                    }}
                  >
                    Publish
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onBulkUpdateComponents(Array.from(checkedIds), {
                        visible: false,
                      });
                      setCheckedIds(new Set());
                    }}
                  >
                    Draft
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => {
                      onBulkDeleteComponents(Array.from(checkedIds));
                      setCheckedIds(new Set());
                    }}
                  >
                    Delete
                  </Button>
                </div>
              )}

              <div className="comp-view-toggle">
                <button
                  type="button"
                  className={`studio-tool-btn ${
                    viewMode === 'grid' ? 'active' : ''
                  }`}
                  onClick={() => setViewMode('grid')}
                  title="Grid view"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className={`studio-tool-btn ${
                    viewMode === 'list' ? 'active' : ''
                  }`}
                  onClick={() => setViewMode('list')}
                  title="List view"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'list' ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>
                      <input
                        type="checkbox"
                        checked={
                          paginated.length > 0 &&
                          paginated.every((c) => checkedIds.has(c.id))
                        }
                        onChange={toggleAllVisible}
                      />
                    </th>
                    <th style={{ width: 42 }}>#</th>
                    <th>Component</th>
                    <th>Category</th>
                    <th>Linked Ecosystems</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                    <th style={{ width: 112 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((comp, idx) => {
                    const num = String(
                      (safePage - 1) * pageSize + idx + 1
                    ).padStart(2, '0');
                    const isSelected = selectedComp?.id === comp.id;
                    const linkedCount = getLinkedCount(comp);
                    const isPub = comp.visible !== false;

                    return (
                      <tr
                        key={comp.id}
                        style={{ cursor: 'pointer' }}
                        className={isSelected ? 'selected' : ''}
                        onClick={() => setSelectedId(comp.id)}
                      >
                        <td onClick={(e) => toggleCheck(comp.id, e)}>
                          <input
                            type="checkbox"
                            checked={checkedIds.has(comp.id)}
                            onChange={() => {}}
                          />
                        </td>
                        <td style={{ fontWeight: 600, color: '#64748b' }}>
                          {num}
                        </td>
                        <td>
                          <div className="studio-comp-cell">
                            {comp.imageUrl ? (
                              <img
                                src={comp.imageUrl}
                                alt=""
                                className="studio-comp-thumb"
                              />
                            ) : (
                              <div className="studio-comp-thumb" />
                            )}
                            <span className="studio-comp-name">
                              {comp.title}
                            </span>
                          </div>
                        </td>
                        <td style={{ color: '#475569' }}>
                          {comp.category || 'General'}
                        </td>
                        <td style={{ color: '#475569' }}>
                          {linkedCount}{' '}
                          {linkedCount === 1 ? 'Ecosystem' : 'Ecosystems'}
                        </td>
                        <td>
                          <Badge variant={isPub ? 'success' : 'warning'}>
                            {isPub ? 'Published' : 'Draft'}
                          </Badge>
                        </td>
                        <td style={{ color: '#64748b', fontSize: 12 }}>
                          {formatUpdated(comp)}
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div className="admin-row-actions">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                comp.ecosystemId &&
                                onPreviewEcosystem(comp.ecosystemId)
                              }
                              title="Preview in ecosystem"
                            >
                              <Eye size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditingModalComp(comp)}
                              title="Edit component"
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setOpenMenuId((cur) =>
                                  cur === comp.id ? null : comp.id
                                )
                              }
                              title="More actions"
                            >
                              <MoreHorizontal size={15} />
                            </Button>
                            {openMenuId === comp.id && (
                              <div className="admin-dropdown-menu">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onOpenInEditor(comp.ecosystemId);
                                  }}
                                >
                                  <MapPin size={14} />
                                  <span>Open in Map</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  style={{ color: '#dc2626' }}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onDeleteComponent(comp.id);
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
                  {paginated.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        style={{
                          textAlign: 'center',
                          padding: 32,
                          color: '#64748b',
                        }}
                      >
                        No components match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="comp-grid-view">
              {paginated.map((comp) => {
                const isSelected = selectedComp?.id === comp.id;
                const isPub = comp.visible !== false;
                return (
                  <div
                    key={comp.id}
                    className={`comp-grid-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedId(comp.id)}
                  >
                    <div
                      className="studio-image-preview-box"
                      style={{ marginBottom: 10 }}
                    >
                      {comp.imageUrl ? (
                        <img src={comp.imageUrl} alt={comp.title} />
                      ) : (
                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          No image
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <strong style={{ fontSize: 13.5, color: '#0f172a' }}>
                        {comp.title}
                      </strong>
                      <Badge variant={isPub ? 'success' : 'warning'}>
                        {isPub ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {comp.category || 'General'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="comp-pagination">
            <span style={{ fontSize: 12.5, color: '#64748b' }}>
              Showing{' '}
              {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)} of{' '}
              {filtered.length} components
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Button
                variant="secondary"
                size="icon"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={15} />
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`comp-page-btn ${p === safePage ? 'active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <Button
                variant="secondary"
                size="icon"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>
        </Card>

        {/* Right-Side Component Details Panel */}
        <aside className="comp-details-card">
          {selectedComp ? (
            <>
              <div className="studio-inspector-header">
                <h3 className="studio-inspector-title">Component Details</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setEditingModalComp(selectedComp)}
                  title="Edit component"
                >
                  <Pencil size={15} />
                </Button>
              </div>
              <div className="studio-inspector-body">
                <div className="studio-image-preview-box">
                  {selectedComp.imageUrl ? (
                    <img
                      src={selectedComp.imageUrl}
                      alt={selectedComp.title}
                    />
                  ) : (
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      No component image
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontSize: 16,
                      fontWeight: 700,
                      color: '#0f172a',
                    }}
                  >
                    {selectedComp.title}
                  </h4>
                  <Badge
                    variant={
                      selectedComp.visible !== false ? 'success' : 'warning'
                    }
                  >
                    {selectedComp.visible !== false ? 'Published' : 'Draft'}
                  </Badge>
                </div>

                <p
                  style={{
                    fontSize: 13,
                    color: '#475569',
                    margin: '0 0 16px',
                    lineHeight: 1.5,
                  }}
                >
                  {selectedComp.shortDescription || 'No description provided.'}
                </p>

                <div className="comp-detail-meta">
                  <div className="comp-detail-row">
                    <span>Category</span>
                    <Badge variant="primary">
                      {selectedComp.category || 'General'}
                    </Badge>
                  </div>
                  <div className="comp-detail-row">
                    <span>Linked Ecosystems</span>
                    <strong>
                      {getLinkedCount(selectedComp)}{' '}
                      {getLinkedCount(selectedComp) === 1
                        ? 'Ecosystem'
                        : 'Ecosystems'}
                    </strong>
                  </div>
                  <div className="comp-detail-row">
                    <span>Last Updated</span>
                    <span>{formatUpdated(selectedComp)}</span>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  style={{ width: '100%', marginTop: 16 }}
                  onClick={() => setEditingModalComp(selectedComp)}
                >
                  <Pencil size={14} />
                  <span>Edit Component</span>
                </Button>
              </div>
            </>
          ) : (
            <div className="studio-inspector-empty">
              Select a component from the table to view its details.
            </div>
          )}
        </aside>
      </div>

      {/* Add / Edit Component Modal */}
      {editingModalComp && (
        <ComponentFormModal
          component={editingModalComp === 'new' ? null : editingModalComp}
          ecosystems={store.ecosystems}
          categories={categories}
          defaultEcoId={defaultEcoId}
          onClose={() => setEditingModalComp(null)}
          onSave={(data) => {
            if (editingModalComp === 'new') {
              const newId = onAddComponent(data);
              if (newId) setSelectedId(newId);
            } else {
              onUpdateComponent(editingModalComp.id, data);
            }
            setEditingModalComp(null);
          }}
        />
      )}

      {showCsvModal && defaultEcoId && (
        <CsvImportModal
          onClose={() => setShowCsvModal(false)}
          onConfirmImport={(rows) => {
            onImportCsv(defaultEcoId, rows);
            setShowCsvModal(false);
          }}
        />
      )}
    </div>
  );
}

function ComponentFormModal({
  component,
  ecosystems,
  categories,
  defaultEcoId,
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState(component?.title || '');
  const [category, setCategory] = useState(component?.category || 'General');
  const [shortDescription, setShortDescription] = useState(
    component?.shortDescription || ''
  );
  const [imageUrl, setImageUrl] = useState(component?.imageUrl || '');
  const [visible, setVisible] = useState(component?.visible !== false);
  const [linkedIds, setLinkedIds] = useState(() =>
    component?.linkedEcosystemIds?.length
      ? component.linkedEcosystemIds
      : component?.ecosystemId
        ? [component.ecosystemId]
        : defaultEcoId
          ? [defaultEcoId]
          : []
  );
  const fileRef = useRef(null);

  const toggleEco = (id) => {
    setLinkedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const primaryEco = linkedIds[0] || defaultEcoId;
    onSave({
      title: title.trim(),
      category: category.trim() || 'General',
      shortDescription: shortDescription.trim(),
      imageUrl,
      visible,
      ecosystemId: primaryEco,
      linkedEcosystemIds: linkedIds.length ? linkedIds : [primaryEco],
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <Dialog
      title={component ? 'Edit Component' : 'Add Component'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="comp-modal-form" variant="primary">
            Save Component
          </Button>
        </>
      }
    >
      <form id="comp-modal-form" onSubmit={handleSubmit}>
        <div className="admin-field">
          <label className="admin-label">Title *</label>
          <input
            type="text"
            className="admin-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="admin-row-2">
          <div className="admin-field">
            <label className="admin-label">Category</label>
            <input
              type="text"
              list="comp-modal-cats"
              className="admin-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <datalist id="comp-modal-cats">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="admin-field">
            <label className="admin-label">Status</label>
            <select
              className="admin-select"
              value={visible ? 'published' : 'draft'}
              onChange={(e) => setVisible(e.target.value === 'published')}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
        <div className="admin-field">
          <label className="admin-label">Short Description</label>
          <textarea
            className="admin-textarea"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
          />
        </div>
        <div className="admin-field">
          <label className="admin-label">Component Image</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} />
              <span>Upload Image</span>
            </Button>
            {imageUrl && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setImageUrl('')}
              >
                Remove
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/webp,image/jpeg"
            style={{ display: 'none' }}
            onChange={handleImage}
          />
        </div>
        <div className="admin-field">
          <label className="admin-label">Linked Ecosystems</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ecosystems.map((eco) => (
              <label
                key={eco.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12.5,
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={linkedIds.includes(eco.id)}
                  onChange={() => toggleEco(eco.id)}
                />
                <span>{eco.name}</span>
              </label>
            ))}
          </div>
        </div>
      </form>
    </Dialog>
  );
}
