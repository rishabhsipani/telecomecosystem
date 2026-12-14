import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Trash2,
  Pencil,
  GripVertical,
  Plus,
  X,
  Check,
} from 'lucide-react';
import { uid } from './ecosystemStore';
import { Button, Accordion } from './ui';

const AUTOSAVE_DELAY_MS = 650;

const ComponentEditorForm = React.memo(function ComponentEditorForm({
  component,
  componentIndex,
  totalComponents,
  features,
  specifications,
  categories,
  onChange,
  onChangeFeatures,
  onChangeSpecs,
  onPrevComponent,
  onNextComponent,
  onDuplicate,
  onDelete,
  onCloseSelection,
  onConfirmHotspot,
}) {
  const fileRef = useRef(null);
  const [openFeatures, setOpenFeatures] = useState(true);
  const [openSpecs, setOpenSpecs] = useState(false);
  const [openApps, setOpenApps] = useState(false);
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving'

  // Local controlled state for instant zero-lag typing
  const [title, setTitle] = useState(component.title || '');
  const [category, setCategory] = useState(component.category || '');
  const [shortDescription, setShortDescription] = useState(
    component.shortDescription || ''
  );
  const [detailedDescription, setDetailedDescription] = useState(
    component.detailedDescription || ''
  );
  const [appsText, setAppsText] = useState(
    (component.applications || []).join(', ')
  );
  const [connectedText, setConnectedText] = useState(
    (component.connectedSystems || []).join(', ')
  );
  const [localFeatures, setLocalFeatures] = useState(features);
  const [localSpecs, setLocalSpecs] = useState(specifications);

  // Refs for debounced flush & unmount flush without stale closures
  const pendingCompPatchRef = useRef(null);
  const pendingFeaturesRef = useRef(null);
  const pendingSpecsRef = useRef(null);
  const timerRef = useRef(null);
  const callbacksRef = useRef({ onChange, onChangeFeatures, onChangeSpecs });
  useEffect(() => {
    callbacksRef.current = { onChange, onChangeFeatures, onChangeSpecs };
  }, [onChange, onChangeFeatures, onChangeSpecs]);

  const flushPending = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const compPatch = pendingCompPatchRef.current;
    const feats = pendingFeaturesRef.current;
    const specs = pendingSpecsRef.current;

    pendingCompPatchRef.current = null;
    pendingFeaturesRef.current = null;
    pendingSpecsRef.current = null;

    if (compPatch && Object.keys(compPatch).length > 0) {
      callbacksRef.current.onChange(compPatch);
    }
    if (feats !== null) {
      callbacksRef.current.onChangeFeatures(feats);
    }
    if (specs !== null) {
      callbacksRef.current.onChangeSpecs(specs);
    }
    setSaveState('saved');
  }, []);

  // Flush any unsaved edits when switching components or unmounting
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (
        pendingCompPatchRef.current &&
        Object.keys(pendingCompPatchRef.current).length > 0
      ) {
        callbacksRef.current.onChange(pendingCompPatchRef.current);
        pendingCompPatchRef.current = null;
      }
      if (pendingFeaturesRef.current !== null) {
        callbacksRef.current.onChangeFeatures(pendingFeaturesRef.current);
        pendingFeaturesRef.current = null;
      }
      if (pendingSpecsRef.current !== null) {
        callbacksRef.current.onChangeSpecs(pendingSpecsRef.current);
        pendingSpecsRef.current = null;
      }
    };
  }, []);

  const scheduleFlush = useCallback(() => {
    setSaveState('saving');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      flushPending();
    }, AUTOSAVE_DELAY_MS);
  }, [flushPending]);

  const queueCompPatch = (patch) => {
    pendingCompPatchRef.current = {
      ...(pendingCompPatchRef.current || {}),
      ...patch,
    };
    scheduleFlush();
  };

  const numLabel = String((componentIndex ?? 0) + 1).padStart(2, '0');

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ imageUrl: reader.result, imageFile: file });
      }
    };
    reader.readAsDataURL(file);
  };

  const addFeature = () => {
    const next = [
      ...localFeatures,
      { id: uid('feat'), componentId: component.id, text: '' },
    ];
    setLocalFeatures(next);
    pendingFeaturesRef.current = next;
    scheduleFlush();
  };

  const updateFeature = (id, text) => {
    const next = localFeatures.map((f) => (f.id === id ? { ...f, text } : f));
    setLocalFeatures(next);
    pendingFeaturesRef.current = next;
    scheduleFlush();
  };

  const removeFeature = (id) => {
    const next = localFeatures.filter((f) => f.id !== id);
    setLocalFeatures(next);
    pendingFeaturesRef.current = next;
    scheduleFlush();
  };

  const addSpec = () => {
    const next = [
      ...localSpecs,
      { id: uid('spec'), componentId: component.id, key: '', value: '' },
    ];
    setLocalSpecs(next);
    pendingSpecsRef.current = next;
    scheduleFlush();
  };

  const updateSpec = (id, field, val) => {
    const next = localSpecs.map((s) =>
      s.id === id ? { ...s, [field]: val } : s
    );
    setLocalSpecs(next);
    pendingSpecsRef.current = next;
    scheduleFlush();
  };

  const removeSpec = (id) => {
    const next = localSpecs.filter((s) => s.id !== id);
    setLocalSpecs(next);
    pendingSpecsRef.current = next;
    scheduleFlush();
  };

  return (
    <aside className="studio-inspector">
      <div className="studio-inspector-header">
        <div className="studio-inspector-title-group">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              flushPending();
              onCloseSelection();
            }}
            title="Deselect component"
          >
            <ArrowLeft size={16} />
          </Button>
          <h3 className="studio-inspector-title">Component {numLabel}</h3>
          <span
            style={{
              fontSize: 11,
              color: saveState === 'saving' ? '#d97706' : '#64748b',
              fontWeight: 500,
            }}
          >
            {saveState === 'saving' ? 'Saving...' : 'Saved'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              flushPending();
              onPrevComponent();
            }}
            disabled={totalComponents <= 1}
            title="Previous component"
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              flushPending();
              onNextComponent();
            }}
            disabled={totalComponents <= 1}
            title="Next component"
          >
            <ChevronRight size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              flushPending();
              onDuplicate();
            }}
            title="Duplicate component"
          >
            <Copy size={15} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            style={{ color: '#dc2626' }}
            onClick={onDelete}
            title="Delete component"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      </div>

      <div className="studio-inspector-body">
        <div className="studio-image-preview-box">
          {component.imageUrl ? (
            <img src={component.imageUrl} alt={title} />
          ) : (
            <span style={{ fontSize: 12, color: '#64748b' }}>
              No component image
            </span>
          )}
          <div className="studio-image-overlay-actions">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => fileRef.current?.click()}
              title="Upload image"
            >
              <Pencil size={14} />
            </Button>
            {component.imageUrl && (
              <Button
                variant="outline-danger"
                size="icon"
                onClick={() => onChange({ imageUrl: '' })}
                title="Remove image"
              >
                <Trash2 size={14} />
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/webp,image/jpeg"
            style={{ display: 'none' }}
            onChange={handleImageUpload}
          />
        </div>

        <div className="admin-field">
          <label className="admin-label">Title *</label>
          <input
            type="text"
            className="admin-input"
            value={title}
            onChange={(e) => {
              const v = e.target.value;
              setTitle(v);
              queueCompPatch({ title: v });
            }}
            onBlur={flushPending}
          />
        </div>

        <div className="admin-field">
          <label className="admin-label">Category</label>
          <input
            type="text"
            list="studio-category-list"
            className="admin-input"
            value={category}
            onChange={(e) => {
              const v = e.target.value;
              setCategory(v);
              queueCompPatch({ category: v });
            }}
            onBlur={flushPending}
          />
          <datalist id="studio-category-list">
            {categories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </div>

        <div className="admin-field">
          <label className="admin-label">Short Description *</label>
          <textarea
            className="admin-textarea"
            value={shortDescription}
            onChange={(e) => {
              const v = e.target.value;
              setShortDescription(v);
              queueCompPatch({ shortDescription: v });
            }}
            onBlur={flushPending}
          />
        </div>

        <Accordion
          title="Key Features"
          count={localFeatures.length}
          open={openFeatures}
          onToggle={() => setOpenFeatures((v) => !v)}
        >
          {localFeatures.map((feat) => (
            <div key={feat.id} className="admin-list-row">
              <GripVertical
                size={15}
                style={{ color: '#94a3b8', flexShrink: 0 }}
              />
              <input
                type="text"
                className="admin-input"
                value={feat.text}
                placeholder="Feature description..."
                onChange={(e) => updateFeature(feat.id, e.target.value)}
                onBlur={flushPending}
              />
              <Button
                variant="ghost"
                size="icon"
                style={{ color: '#dc2626', flexShrink: 0 }}
                onClick={() => removeFeature(feat.id)}
                title="Remove feature"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            style={{ color: '#2563eb', paddingLeft: 0 }}
            onClick={addFeature}
          >
            <Plus size={14} />
            <span>Add Feature</span>
          </Button>
        </Accordion>

        <Accordion
          title="Technical Specifications"
          count={localSpecs.length}
          open={openSpecs}
          onToggle={() => setOpenSpecs((v) => !v)}
        >
          {localSpecs.map((spec) => (
            <div key={spec.id} className="admin-kv-row">
              <input
                type="text"
                className="admin-input"
                placeholder="Key"
                value={spec.key}
                onChange={(e) => updateSpec(spec.id, 'key', e.target.value)}
                onBlur={flushPending}
              />
              <input
                type="text"
                className="admin-input"
                placeholder="Value"
                value={spec.value}
                onChange={(e) => updateSpec(spec.id, 'value', e.target.value)}
                onBlur={flushPending}
              />
              <Button
                variant="ghost"
                size="icon"
                style={{ color: '#dc2626' }}
                onClick={() => removeSpec(spec.id)}
                title="Remove specification"
              >
                <X size={14} />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            style={{ color: '#2563eb', paddingLeft: 0 }}
            onClick={addSpec}
          >
            <Plus size={14} />
            <span>Add Specification</span>
          </Button>
        </Accordion>

        <Accordion
          title="Applications"
          open={openApps}
          onToggle={() => setOpenApps((v) => !v)}
        >
          <div className="admin-field">
            <label className="admin-label">
              Key Applications (comma-separated)
            </label>
            <input
              type="text"
              className="admin-input"
              value={appsText}
              onChange={(e) => {
                const v = e.target.value;
                setAppsText(v);
                queueCompPatch({
                  applications: v
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                });
              }}
              onBlur={flushPending}
            />
          </div>
          <div className="admin-field">
            <label className="admin-label">
              Connected Systems (comma-separated)
            </label>
            <input
              type="text"
              className="admin-input"
              value={connectedText}
              onChange={(e) => {
                const v = e.target.value;
                setConnectedText(v);
                queueCompPatch({
                  connectedSystems: v
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                });
              }}
              onBlur={flushPending}
            />
          </div>
          <div className="admin-field">
            <label className="admin-label">Detailed Description</label>
            <textarea
              className="admin-textarea"
              value={detailedDescription}
              onChange={(e) => {
                const v = e.target.value;
                setDetailedDescription(v);
                queueCompPatch({ detailedDescription: v });
              }}
              onBlur={flushPending}
            />
          </div>
          <div className="admin-row-2">
            <div className="admin-field">
              <label className="admin-label">Status</label>
              <select
                className="admin-select"
                value={component.visible !== false ? 'published' : 'draft'}
                onChange={(e) =>
                  onChange({ visible: e.target.value === 'published' })
                }
              >
                <option value="published">Published</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
            <div className="admin-field">
              <label className="admin-label">Display Order</label>
              <input
                type="number"
                className="admin-input"
                value={component.order ?? 1}
                onChange={(e) =>
                  onChange({ order: Number(e.target.value) || 1 })
                }
              />
            </div>
          </div>
        </Accordion>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <Button
            variant="primary"
            style={{ width: '100%' }}
            onClick={() => {
              flushPending();
              if (onConfirmHotspot) {
                onConfirmHotspot({ ...component, title });
              }
            }}
          >
            <Check size={16} />
            <span>Add Hotspot</span>
          </Button>
        </div>
      </div>
    </aside>
  );
});

const ComponentEditor = React.memo(function ComponentEditor(props) {
  const { component } = props;
  if (!component) {
    return (
      <aside className="studio-inspector">
        <div className="studio-inspector-empty">
          <p style={{ fontWeight: 600, color: '#0f172a', marginBottom: 6 }}>
            No Component Selected
          </p>
          <p style={{ margin: 0 }}>
            Click a numbered hotspot on the map or select a row in the
            Components table to edit its details.
          </p>
        </div>
      </aside>
    );
  }

  return <ComponentEditorForm key={component.id} {...props} />;
});

export default ComponentEditor;
