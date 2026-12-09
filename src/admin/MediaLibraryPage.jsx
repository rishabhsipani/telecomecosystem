import React, { useState, useMemo, useRef } from 'react';
import {
  Images,
  Image as ImageIcon,
  Film,
  FileText,
  Search,
  LayoutGrid,
  List,
  Upload,
  MoreHorizontal,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import { uid } from './ecosystemStore';
import { Button, Card, PageHeader, Dialog } from './ui';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function detectMediaType(mime = '', name = '') {
  const lower = `${mime} ${name}`.toLowerCase();
  if (lower.includes('video') || /\.(mp4|webm|mov)$/.test(lower)) {
    return 'video';
  }
  if (
    lower.includes('pdf') ||
    lower.includes('document') ||
    /\.(pdf|doc|docx|txt|csv)$/.test(lower)
  ) {
    return 'document';
  }
  return 'image';
}

export default function MediaLibraryPage({
  store,
  onAddMedia,
  onUpdateMedia,
  onDeleteMedia,
}) {
  const [tab, setTab] = useState('all'); // 'all' | 'image' | 'video' | 'document'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [ecosystemFilter, setEcosystemFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [openMenuId, setOpenMenuId] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [renameItem, setRenameItem] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const fileRef = useRef(null);

  const allMedia = useMemo(() => {
    const existingUrls = new Set(store.media.map((m) => m.url));
    const derived = [];
    store.ecosystems.forEach((eco) => {
      if (eco.imageUrl && !existingUrls.has(eco.imageUrl)) {
        existingUrls.add(eco.imageUrl);
        derived.push({
          id: `derived-eco-${eco.id}`,
          name: `${eco.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.jpg`,
          url: eco.imageUrl,
          type: 'image',
          format: 'JPG',
          size: 2400000,
          ecosystemId: eco.id,
          isDerived: true,
        });
      }
    });
    store.components.forEach((comp) => {
      if (comp.imageUrl && !existingUrls.has(comp.imageUrl)) {
        existingUrls.add(comp.imageUrl);
        const ext = comp.imageUrl.includes('.webp') ? 'WEBP' : 'JPG';
        derived.push({
          id: `derived-comp-${comp.id}`,
          name: `${comp.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${ext.toLowerCase()}`,
          url: comp.imageUrl,
          type: 'image',
          format: ext,
          size: 1800000,
          ecosystemId: comp.ecosystemId,
          componentId: comp.id,
          isDerived: true,
        });
      }
    });
    return [...store.media, ...derived];
  }, [store.media, store.ecosystems, store.components]);

  const counts = useMemo(() => {
    let image = 0;
    let video = 0;
    let document = 0;
    allMedia.forEach((m) => {
      if (m.type === 'video') video += 1;
      else if (m.type === 'document') document += 1;
      else image += 1;
    });
    return { all: allMedia.length, image, video, document };
  }, [allMedia]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMedia.filter((m) => {
      if (tab !== 'all' && m.type !== tab) return false;
      if (typeFilter !== 'ALL' && m.type !== typeFilter) return false;
      if (ecosystemFilter !== 'ALL' && m.ecosystemId !== ecosystemFilter) {
        return false;
      }
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allMedia, tab, typeFilter, ecosystemFilter, search]);

  const handleUploadFiles = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const type = detectMediaType(file.type, file.name);
        const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
        onAddMedia({
          id: uid('media'),
          name: file.name,
          url: reader.result,
          type,
          format: ext,
          size: file.size,
          ecosystemId:
            ecosystemFilter !== 'ALL'
              ? ecosystemFilter
              : store.ecosystems[0]?.id || '',
          createdAt: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <div className="admin-page">
      <PageHeader
        title="Media Library"
        description="Manage images, videos and other media assets used across your ecosystems"
        actions={
          <Button variant="primary" onClick={() => fileRef.current?.click()}>
            <Upload size={15} />
            <span>Upload Media</span>
          </Button>
        }
      />

      {/* Media Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${tab === 'all' ? 'active' : ''}`}
          onClick={() => setTab('all')}
        >
          <Images size={15} />
          <span>All Media ({counts.all})</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === 'image' ? 'active' : ''}`}
          onClick={() => setTab('image')}
        >
          <ImageIcon size={15} />
          <span>Images ({counts.image})</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === 'video' ? 'active' : ''}`}
          onClick={() => setTab('video')}
        >
          <Film size={15} />
          <span>Videos ({counts.video})</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${tab === 'document' ? 'active' : ''}`}
          onClick={() => setTab('document')}
        >
          <FileText size={15} />
          <span>Documents ({counts.document})</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="media-toolbar">
        <div className="admin-toolbar-group">
          <div className="admin-search-wrap">
            <Search size={14} className="admin-search-icon" />
            <input
              type="search"
              className="admin-search-input"
              style={{ width: 240 }}
              placeholder="Search media by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="admin-select-sm"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="document">Documents</option>
          </select>
          <select
            className="admin-select-sm"
            value={ecosystemFilter}
            onChange={(e) => setEcosystemFilter(e.target.value)}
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
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,video/*,.pdf,.doc,.docx,.txt,.csv"
            style={{ display: 'none' }}
            onChange={handleUploadFiles}
          />
        </div>
      </div>

      {/* Gallery Grid or List */}
      {viewMode === 'grid' ? (
        <div className="media-grid">
          {filtered.map((item) => (
            <div key={item.id} className="media-card">
              <div
                className="media-thumb"
                onClick={() => setPreviewItem(item)}
              >
                {item.type === 'image' ? (
                  <img src={item.url} alt={item.name} />
                ) : item.type === 'video' ? (
                  <div className="media-placeholder">
                    <Film size={20} />
                    <span>Video</span>
                  </div>
                ) : (
                  <div className="media-placeholder">
                    <FileText size={20} />
                    <span>{item.format}</span>
                  </div>
                )}
                <span className="media-type-badge">
                  {item.type === 'video' ? (
                    <Film size={13} />
                  ) : item.type === 'document' ? (
                    <FileText size={13} />
                  ) : (
                    <ImageIcon size={13} />
                  )}
                </span>
              </div>

              <div className="media-card-footer">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p className="media-filename" title={item.name}>
                    {item.name}
                  </p>
                  <p className="media-meta">
                    {formatBytes(item.size)} • {item.format || 'FILE'}
                  </p>
                </div>
                <div style={{ position: 'relative' }}>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setOpenMenuId((cur) => (cur === item.id ? null : item.id))
                    }
                    title="Actions"
                  >
                    <MoreHorizontal size={15} />
                  </Button>
                  {openMenuId === item.id && (
                    <div className="admin-dropdown-menu">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setOpenMenuId(null);
                          setPreviewItem(item);
                        }}
                      >
                        <Eye size={14} />
                        <span>Preview</span>
                      </Button>
                      {!item.isDerived && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setOpenMenuId(null);
                              setRenameItem(item);
                              setRenameValue(item.name);
                            }}
                          >
                            <Pencil size={14} />
                            <span>Rename</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            style={{ color: '#dc2626' }}
                            onClick={() => {
                              setOpenMenuId(null);
                              onDeleteMedia(item.id);
                            }}
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Format</th>
                  <th style={{ width: 96 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="studio-comp-cell">
                        {item.type === 'image' ? (
                          <img
                            src={item.url}
                            alt=""
                            className="studio-comp-thumb"
                          />
                        ) : (
                          <div className="studio-comp-thumb" />
                        )}
                        <span className="studio-comp-name">{item.name}</span>
                      </div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{item.type}</td>
                    <td>{formatBytes(item.size)}</td>
                    <td>{item.format}</td>
                    <td>
                      <div className="admin-row-actions">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setPreviewItem(item)}
                          title="Preview"
                        >
                          <Eye size={15} />
                        </Button>
                        {!item.isDerived && (
                          <Button
                            variant="ghost"
                            size="icon"
                            style={{ color: '#dc2626' }}
                            onClick={() => onDeleteMedia(item.id)}
                            title="Delete"
                          >
                            <Trash2 size={15} />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {previewItem && (
        <Dialog title={previewItem.name} onClose={() => setPreviewItem(null)}>
          <div style={{ textAlign: 'center' }}>
            {previewItem.type === 'image' ? (
              <img
                src={previewItem.url}
                alt={previewItem.name}
                style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8 }}
              />
            ) : previewItem.type === 'video' ? (
              <video
                src={previewItem.url}
                controls
                style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8 }}
              />
            ) : (
              <p style={{ color: '#475569' }}>
                Document preview: <strong>{previewItem.name}</strong> (
                {formatBytes(previewItem.size)})
              </p>
            )}
          </div>
        </Dialog>
      )}

      {renameItem && (
        <Dialog
          title="Rename Media"
          size="sm"
          onClose={() => setRenameItem(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setRenameItem(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (renameValue.trim()) {
                    onUpdateMedia(renameItem.id, { name: renameValue.trim() });
                  }
                  setRenameItem(null);
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <input
            type="text"
            className="admin-input"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            autoFocus
          />
        </Dialog>
      )}
    </div>
  );
}
