import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Eye,
  Share2,
  MapPin,
  FileText,
  Settings,
  MousePointer2,
  Plus,
  Trash2,
  ZoomOut,
  ZoomIn,
  RotateCcw,
  Maximize2,
  Minimize2,
  Search,
  Upload,
  Pencil,
  CheckCircle2,
  FileEdit,
} from 'lucide-react';
import ComponentEditor from './ComponentEditor';
import CsvImportModal from './CsvImportModal';
import { Button, Card, Badge, Breadcrumb } from './ui';
import {
  computeContainSize,
  clampViewportTransform,
  zoomAtPoint,
  clientToNormalizedImageCoords,
} from '../utils/viewportMath';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

const EcosystemDetailsForm = React.memo(function EcosystemDetailsForm({
  ecosystem,
  replaceImageRef,
  handleReplaceImage,
  onUpdateEcosystem,
}) {
  const [ecoName, setEcoName] = useState(ecosystem.name || '');
  const [ecoDesc, setEcoDesc] = useState(ecosystem.description || '');

  const commitDetails = () => {
    const patch = {};
    if (ecoName !== ecosystem.name) patch.name = ecoName;
    if (ecoDesc !== (ecosystem.description || '')) patch.description = ecoDesc;
    if (Object.keys(patch).length > 0) {
      onUpdateEcosystem(patch);
    }
  };

  return (
    <Card style={{ maxWidth: 680, padding: 24 }}>
      <h2 className="overview-card-title" style={{ marginBottom: 16 }}>
        Ecosystem Details
      </h2>
      <div className="admin-field">
        <label className="admin-label">Ecosystem Name</label>
        <input
          type="text"
          className="admin-input"
          value={ecoName}
          onChange={(e) => setEcoName(e.target.value)}
          onBlur={commitDetails}
        />
      </div>
      <div className="admin-field">
        <label className="admin-label">Description</label>
        <textarea
          className="admin-textarea"
          value={ecoDesc}
          onChange={(e) => setEcoDesc(e.target.value)}
          onBlur={commitDetails}
        />
      </div>
      <div className="admin-field">
        <label className="admin-label">
          Base Ecosystem Image (replacing keeps all hotspots)
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button
            variant="secondary"
            onClick={() => replaceImageRef.current?.click()}
          >
            <Upload size={15} />
            <span>Replace Base Image</span>
          </Button>
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {ecosystem.imageWidth} x {ecosystem.imageHeight}px
          </span>
        </div>
        <input
          ref={replaceImageRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          onChange={handleReplaceImage}
        />
      </div>
      <div style={{ marginTop: 16 }}>
        <Button variant="primary" onClick={commitDetails}>
          Save Details
        </Button>
      </div>
    </Card>
  );
});

const HotspotMapper = React.memo(function HotspotMapper({
  ecosystem,
  components,
  features,
  specifications,
  onBackToDashboard,
  onPreview,
  onShareLink,
  onUpdateEcosystem,
  onAddHotspotAt,
  onPlaceUnmapped,
  onUpdateComponent,
  onCommitHotspotPosition,
  onUpdateFeatures,
  onUpdateSpecs,
  onDuplicateComponent,
  onDeleteComponent,
  onImportCsv,
  onSaveDraft,
  onPublishChanges,
  onConfirmHotspot,
}) {
  const [selectedId, setSelectedId] = useState(
    () => components[0]?.id || null
  );
  const [activeTab, setActiveTab] = useState('map'); // 'map' | 'details' | 'settings'
  const [toolMode, setToolMode] = useState('select'); // 'select' | 'add'
  const [placingComponentId, setPlacingComponentId] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [imgDims, setImgDims] = useState({
    width: ecosystem.imageWidth || 1672,
    height: ecosystem.imageHeight || 941,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [checkedIds, setCheckedIds] = useState(() => new Set());

  const viewportRef = useRef(null);
  const stageRef = useRef(null);
  const replaceImageRef = useRef(null);
  const dragStateRef = useRef(null);
  const touchPinchRef = useRef(null);
  const transformRef = useRef(transform);
  useEffect(() => {
    transformRef.current = transform;
  }, [transform]);

  const stageSize = useMemo(
    () =>
      computeContainSize(
        viewportSize.width,
        viewportSize.height,
        imgDims.width,
        imgDims.height
      ),
    [viewportSize.width, viewportSize.height, imgDims.width, imgDims.height]
  );

  const resetView = useCallback(() => {
    const vpW = viewportSize.width;
    const vpH = viewportSize.height;
    const s = computeContainSize(vpW, vpH, imgDims.width, imgDims.height);
    setTransform({
      x: (vpW - s.width) / 2,
      y: (vpH - s.height) / 2,
      scale: 1,
    });
  }, [viewportSize.width, viewportSize.height, imgDims.width, imgDims.height]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const updateSize = () => {
      const vpW = vp.clientWidth;
      const vpH = vp.clientHeight;
      setViewportSize({ width: vpW, height: vpH });
      setTransform((prev) => {
        const s = computeContainSize(vpW, vpH, imgDims.width, imgDims.height);
        const clamped = clampViewportTransform(
          prev.x,
          prev.y,
          prev.scale,
          vpW,
          vpH,
          s.width,
          s.height
        );
        return { ...prev, x: clamped.x, y: clamped.y };
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(vp);
    return () => ro.disconnect();
  }, [imgDims.width, imgDims.height, activeTab, isFullscreen]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const handleWheel = (e) => {
      e.preventDefault();
      const t = transformRef.current;
      const delta = e.deltaY > 0 ? -0.12 : 0.12;
      const nextScale = Math.min(
        MAX_ZOOM,
        Math.max(MIN_ZOOM, +(t.scale + delta).toFixed(3))
      );
      if (nextScale === t.scale) return;
      const rect = vp.getBoundingClientRect();
      const focalX = e.clientX - rect.left;
      const focalY = e.clientY - rect.top;
      setTransform(
        zoomAtPoint(
          t,
          nextScale,
          focalX,
          focalY,
          vp.clientWidth,
          vp.clientHeight,
          stageSize.width,
          stageSize.height
        )
      );
    };
    vp.addEventListener('wheel', handleWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleWheel);
  }, [stageSize.width, stageSize.height, activeTab]);

  const orderedComponents = useMemo(
    () => [...components].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [components]
  );

  const categories = useMemo(() => {
    const set = new Set();
    orderedComponents.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [orderedComponents]);

  const filteredComponents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedComponents.filter((c) => {
      const matchesCat =
        categoryFilter === 'ALL' || c.category === categoryFilter;
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [orderedComponents, search, categoryFilter]);

  const selectedIndex = orderedComponents.findIndex((c) => c.id === selectedId);
  const selectedComponent =
    selectedIndex >= 0 ? orderedComponents[selectedIndex] : null;
  const selectedFeatures = useMemo(
    () => features.filter((f) => f.componentId === selectedId),
    [features, selectedId]
  );
  const selectedSpecs = useMemo(
    () => specifications.filter((s) => s.componentId === selectedId),
    [specifications, selectedId]
  );

  const handleEditorChange = useCallback(
    (patch) => {
      if (selectedId) onUpdateComponent(selectedId, patch);
    },
    [selectedId, onUpdateComponent]
  );
  const handleEditorFeatures = useCallback(
    (next) => {
      if (selectedId) onUpdateFeatures(selectedId, next);
    },
    [selectedId, onUpdateFeatures]
  );
  const handleEditorSpecs = useCallback(
    (next) => {
      if (selectedId) onUpdateSpecs(selectedId, next);
    },
    [selectedId, onUpdateSpecs]
  );
  const handlePrevComp = useCallback(() => {
    if (orderedComponents.length === 0) return;
    const prevIdx =
      (selectedIndex - 1 + orderedComponents.length) % orderedComponents.length;
    setSelectedId(orderedComponents[prevIdx].id);
  }, [orderedComponents, selectedIndex]);
  const handleNextComp = useCallback(() => {
    if (orderedComponents.length === 0) return;
    const nextIdx = (selectedIndex + 1) % orderedComponents.length;
    setSelectedId(orderedComponents[nextIdx].id);
  }, [orderedComponents, selectedIndex]);
  const handleDupComp = useCallback(async () => {
    if (!selectedId) return;
    const dupId = await onDuplicateComponent(selectedId);
    if (dupId) setSelectedId(dupId);
  }, [selectedId, onDuplicateComponent]);
  const handleDelComp = useCallback(() => {
    if (selectedId) onDeleteComponent(selectedId);
  }, [selectedId, onDeleteComponent]);
  const handleCloseComp = useCallback(() => setSelectedId(null), []);

  const getNormalizedCoords = (clientX, clientY) =>
    clientToNormalizedImageCoords(
      clientX,
      clientY,
      stageRef.current?.getBoundingClientRect()
    );

  const handleZoomBy = (delta) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const nextScale = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, +(transform.scale + delta).toFixed(2))
    );
    setTransform(
      zoomAtPoint(
        transform,
        nextScale,
        vp.clientWidth / 2,
        vp.clientHeight / 2,
        vp.clientWidth,
        vp.clientHeight,
        stageSize.width,
        stageSize.height
      )
    );
  };

  const handleViewportPointerDown = (e) => {
    if (e.target.closest('.studio-marker')) return;

    if (placingComponentId) {
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      if (coords) {
        onPlaceUnmapped(placingComponentId, coords.x, coords.y);
        setSelectedId(placingComponentId);
        setPlacingComponentId(null);
      }
      return;
    }

    if (toolMode === 'add') {
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      if (coords) {
        Promise.resolve(onAddHotspotAt(coords.x, coords.y)).then((newId) => {
          if (newId) setSelectedId(newId);
        });
        setToolMode('select');
      }
      return;
    }

    if (transform.scale <= 1) return;

    setIsPanning(true);
    dragStateRef.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origPanX: transform.x,
      origPanY: transform.y,
    };
  };

  const handleMarkerPointerDown = (e, compId) => {
    e.stopPropagation();
    setSelectedId(compId);
    dragStateRef.current = {
      type: 'marker',
      compId,
    };
  };

  const handleViewportPointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (drag.type === 'pan') {
      const vp = viewportRef.current;
      if (!vp) return;
      const rawX = drag.origPanX + (e.clientX - drag.startX);
      const rawY = drag.origPanY + (e.clientY - drag.startY);
      const clamped = clampViewportTransform(
        rawX,
        rawY,
        transformRef.current.scale,
        vp.clientWidth,
        vp.clientHeight,
        stageSize.width,
        stageSize.height
      );
      setTransform((prev) => ({ ...prev, x: clamped.x, y: clamped.y }));
    } else if (drag.type === 'marker') {
      const coords = getNormalizedCoords(e.clientX, e.clientY);
      if (coords) {
        drag.lastCoords = coords;
        onUpdateComponent(
          drag.compId,
          { x: coords.x, y: coords.y, mapped: true },
          { localOnly: true }
        );
      }
    }
  };

  const handleViewportPointerUp = () => {
    const drag = dragStateRef.current;
    if (drag?.type === 'pan') setIsPanning(false);
    if (drag?.type === 'marker' && drag.lastCoords && onCommitHotspotPosition) {
      onCommitHotspotPosition(
        drag.compId,
        drag.lastCoords.x,
        drag.lastCoords.y
      );
    }
    dragStateRef.current = null;
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchPinchRef.current = {
        dist: Math.hypot(dx, dy),
        scale: transformRef.current.scale,
      };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && touchPinchRef.current) {
      const vp = viewportRef.current;
      if (!vp) return;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const nextScale = Math.min(
        MAX_ZOOM,
        Math.max(
          MIN_ZOOM,
          +(touchPinchRef.current.scale * (dist / touchPinchRef.current.dist)).toFixed(3)
        )
      );
      const rect = vp.getBoundingClientRect();
      const focalX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const focalY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      setTransform(
        zoomAtPoint(
          transformRef.current,
          nextScale,
          focalX,
          focalY,
          vp.clientWidth,
          vp.clientHeight,
          stageSize.width,
          stageSize.height
        )
      );
    }
  };

  const handleTouchEnd = () => {
    touchPinchRef.current = null;
  };

  const handleReplaceImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const img = new Image();
        img.onload = () => {
          onUpdateEcosystem({
            imageUrl: reader.result,
            imageFile: file,
            imageWidth: img.naturalWidth || ecosystem.imageWidth,
            imageHeight: img.naturalHeight || ecosystem.imageHeight,
          });
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCheck = (id, e) => {
    e.stopPropagation();
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formattedDate = ecosystem.updatedAt
    ? new Date(ecosystem.updatedAt).toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now';

  const isPublished = ecosystem.status !== 'draft';

  return (
    <div className="admin-page">
      {/* Top Breadcrumb & Timestamp */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <Breadcrumb
          items={[
            {
              label: 'Ecosystems',
              icon: <ArrowLeft size={14} />,
              onClick: onBackToDashboard,
            },
            { label: 'Edit Ecosystem' },
          ]}
        />
        <span style={{ fontSize: 12, color: '#64748b' }}>
          Last updated: {formattedDate}
        </span>
      </div>

      {/* Header Row */}
      <div className="ui-page-header" style={{ marginBottom: 18 }}>
        <div className="ui-page-header-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="ui-page-title">{ecosystem.name}</h1>
            <Badge variant={isPublished ? 'success' : 'warning'}>
              {isPublished ? (
                <>
                  <CheckCircle2 size={12} />
                  <span>Published</span>
                </>
              ) : (
                <>
                  <FileEdit size={12} />
                  <span>Draft</span>
                </>
              )}
            </Badge>
          </div>
          {ecosystem.description && (
            <p className="ui-page-desc">{ecosystem.description}</p>
          )}
        </div>

        <div className="ui-page-actions">
          <Button variant="secondary" onClick={onPreview}>
            <Eye size={15} />
            <span>Preview Live</span>
          </Button>
          <Button variant="secondary" onClick={onShareLink}>
            <Share2 size={15} />
            <span>Share Link</span>
          </Button>
          <Button variant="secondary" onClick={onSaveDraft}>
            Save Draft
          </Button>
          <Button variant="primary" onClick={onPublishChanges}>
            Publish Changes
          </Button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
        >
          <MapPin size={15} />
          <span>Map & Components</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          <FileText size={15} />
          <span>Ecosystem Details</span>
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <Settings size={15} />
          <span>Settings</span>
        </button>
      </div>

      {activeTab === 'map' && (
        <div className="eco-editor-grid">
          {/* Left: Interactive Map + Components Table */}
          <div className="eco-editor-main">
            <div
              className={`studio-map-card ${isFullscreen ? 'fullscreen' : ''}`}
            >
              <div className="studio-map-toolbar">
                <button
                  type="button"
                  className={`studio-tool-btn ${
                    toolMode === 'select' && !placingComponentId ? 'active' : ''
                  }`}
                  onClick={() => {
                    setToolMode('select');
                    setPlacingComponentId(null);
                  }}
                  title="Select & Drag"
                >
                  <MousePointer2 size={15} />
                </button>
                <button
                  type="button"
                  className={`studio-tool-btn ${
                    toolMode === 'add' ? 'active' : ''
                  }`}
                  onClick={() => {
                    setToolMode((m) => (m === 'add' ? 'select' : 'add'));
                    setPlacingComponentId(null);
                  }}
                >
                  <Plus size={14} />
                  <span>Add Hotspot</span>
                </button>
                <button
                  type="button"
                  className="studio-tool-btn"
                  disabled={!selectedId}
                  onClick={() => selectedId && onDeleteComponent(selectedId)}
                  title="Delete selected hotspot"
                >
                  <Trash2 size={15} />
                </button>
                <span className="studio-tool-divider" />
                <button
                  type="button"
                  className="studio-tool-btn"
                  onClick={() => setIsFullscreen((f) => !f)}
                  title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                >
                  {isFullscreen ? (
                    <Minimize2 size={15} />
                  ) : (
                    <Maximize2 size={15} />
                  )}
                </button>
              </div>

              <div className="studio-map-hint">
                Scroll to zoom · Drag to pan
              </div>

              <div className="studio-map-zoom-bar">
                <button
                  type="button"
                  className="studio-tool-btn"
                  disabled={transform.scale <= MIN_ZOOM}
                  onClick={() => handleZoomBy(-ZOOM_STEP)}
                  title="Zoom out"
                >
                  <ZoomOut size={15} />
                </button>
                <span className="studio-zoom-label">
                  {Math.round(transform.scale * 100)}%
                </span>
                <button
                  type="button"
                  className="studio-tool-btn"
                  disabled={transform.scale >= MAX_ZOOM}
                  onClick={() => handleZoomBy(ZOOM_STEP)}
                  title="Zoom in"
                >
                  <ZoomIn size={15} />
                </button>
                <span className="studio-tool-divider" />
                <button
                  type="button"
                  className="studio-tool-btn"
                  onClick={resetView}
                  title="Reset zoom & view"
                >
                  <RotateCcw size={14} />
                </button>
              </div>

              <div
                ref={viewportRef}
                className={`studio-map-viewport ${
                  toolMode === 'add' || placingComponentId
                    ? 'add-mode'
                    : isPanning
                      ? 'panning'
                      : transform.scale > 1
                        ? 'can-pan'
                        : ''
                }`}
                onPointerDown={handleViewportPointerDown}
                onPointerMove={handleViewportPointerMove}
                onPointerUp={handleViewportPointerUp}
                onPointerLeave={handleViewportPointerUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <div
                  ref={stageRef}
                  className="studio-map-stage"
                  style={{
                    width: `${stageSize.width}px`,
                    height: `${stageSize.height}px`,
                    transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
                  }}
                >
                  <img
                    src={ecosystem.imageUrl}
                    alt={ecosystem.name}
                    className="studio-map-img"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setImgDims({
                          width: img.naturalWidth,
                          height: img.naturalHeight,
                        });
                      }
                    }}
                  />
                  {orderedComponents.map((comp, idx) => {
                    if (!comp.mapped || comp.x === null || comp.y === null) {
                      return null;
                    }
                    const num = String(idx + 1).padStart(2, '0');
                    const invScale = 1 / Math.sqrt(transform.scale);
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        className={`studio-marker ${
                          selectedId === comp.id ? 'selected' : ''
                        } ${comp.visible === false ? 'hidden-comp' : ''}`}
                        style={{
                          left: `${comp.x}%`,
                          top: `${comp.y}%`,
                          transform: `translate(-50%, -50%) scale(${invScale})`,
                        }}
                        onPointerDown={(e) => handleMarkerPointerDown(e, comp.id)}
                        title={comp.title}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Components Table Below Map */}
            <Card>
              <div className="admin-table-toolbar">
                <div className="admin-toolbar-group">
                  <h2 className="overview-card-title">
                    Components ({orderedComponents.length})
                  </h2>
                  <div className="admin-search-wrap">
                    <Search size={14} className="admin-search-icon" />
                    <input
                      type="search"
                      className="admin-search-input"
                      placeholder="Search components..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <select
                    className="admin-select-sm"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="admin-toolbar-group">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      const newId = await onAddHotspotAt(50, 50);
                      if (newId) setSelectedId(newId);
                    }}
                  >
                    <Plus size={14} />
                    <span>Add Component</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowCsvModal(true)}
                  >
                    <Upload size={14} />
                    <span>Import CSV</span>
                  </Button>
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }} />
                      <th style={{ width: 46 }}>#</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Position (X, Y)</th>
                      <th>Status</th>
                      <th style={{ width: 88 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredComponents.map((comp) => {
                      const globalIdx = orderedComponents.findIndex(
                        (c) => c.id === comp.id
                      );
                      const num = String(globalIdx + 1).padStart(2, '0');
                      const isSelected = selectedId === comp.id;
                      const posText =
                        comp.mapped && comp.x !== null && comp.y !== null
                          ? `${Number(comp.x).toFixed(2)}%, ${Number(
                              comp.y
                            ).toFixed(2)}%`
                          : 'Unmapped';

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
                          <td
                            style={{
                              fontVariantNumeric: 'tabular-nums',
                              color: comp.mapped ? '#475569' : '#d97706',
                            }}
                          >
                            {posText}
                            {!comp.mapped && (
                              <Button
                                variant="ghost"
                                size="sm"
                                style={{ marginLeft: 6, color: '#2563eb' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPlacingComponentId(comp.id);
                                }}
                              >
                                Place
                              </Button>
                            )}
                          </td>
                          <td>
                            <Badge
                              variant={
                                comp.visible !== false ? 'success' : 'warning'
                              }
                            >
                              {comp.visible !== false ? 'Published' : 'Draft'}
                            </Badge>
                          </td>
                          <td>
                            <div
                              className="admin-row-actions"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedId(comp.id)}
                                title="Edit component"
                              >
                                <Pencil size={14} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                style={{ color: '#dc2626' }}
                                onClick={() => onDeleteComponent(comp.id)}
                                title="Delete component"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Right: Component Editor Card */}
          <ComponentEditor
            component={selectedComponent}
            componentIndex={selectedIndex}
            totalComponents={orderedComponents.length}
            features={selectedFeatures}
            specifications={selectedSpecs}
            categories={categories}
            onChange={handleEditorChange}
            onChangeFeatures={handleEditorFeatures}
            onChangeSpecs={handleEditorSpecs}
            onPrevComponent={handlePrevComp}
            onNextComponent={handleNextComp}
            onDuplicate={handleDupComp}
            onDelete={handleDelComp}
            onCloseSelection={handleCloseComp}
            onConfirmHotspot={onConfirmHotspot}
          />
        </div>
      )}

      {activeTab === 'details' && (
        <EcosystemDetailsForm
          key={ecosystem.id}
          ecosystem={ecosystem}
          replaceImageRef={replaceImageRef}
          handleReplaceImage={handleReplaceImage}
          onUpdateEcosystem={onUpdateEcosystem}
        />
      )}

      {activeTab === 'settings' && (
        <Card style={{ maxWidth: 680, padding: 24 }}>
          <h2 className="overview-card-title" style={{ marginBottom: 16 }}>
            Ecosystem Settings
          </h2>
          <div className="admin-field">
            <label className="admin-label">Publication Status</label>
            <select
              className="admin-select"
              value={ecosystem.status || 'published'}
              onChange={(e) => onUpdateEcosystem({ status: e.target.value })}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </Card>
      )}

      {showCsvModal && (
        <CsvImportModal
          onClose={() => setShowCsvModal(false)}
          onConfirmImport={(rows) => {
            onImportCsv(rows);
            setShowCsvModal(false);
          }}
        />
      )}
    </div>
  );
});

export default HotspotMapper;
