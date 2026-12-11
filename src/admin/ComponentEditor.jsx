import React, { useRef, useState } from 'react';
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

export default function ComponentEditor({
  component,
  componentIndex,
  totalComponents,
  features,
  specifications,
  categories = [],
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
    onChangeFeatures([
      ...features,
      { id: uid('feat'), componentId: component.id, text: '' },
    ]);
  };
  const updateFeature = (id, text) => {
    onChangeFeatures(
      features.map((f) => (f.id === id ? { ...f, text } : f))
    );
  };
  const removeFeature = (id) => {
    onChangeFeatures(features.filter((f) => f.id !== id));
  };

  const addSpec = () => {
    onChangeSpecs([
      ...specifications,
      { id: uid('spec'), componentId: component.id, key: '', value: '' },
    ]);
  };
  const updateSpec = (id, field, val) => {
    onChangeSpecs(
      specifications.map((s) => (s.id === id ? { ...s, [field]: val } : s))
    );
  };
  const removeSpec = (id) => {
    onChangeSpecs(specifications.filter((s) => s.id !== id));
  };

  const appsText = (component.applications || []).join(', ');
  const connectedText = (component.connectedSystems || []).join(', ');

  return (
    <aside className="studio-inspector">
      <div className="studio-inspector-header">
        <div className="studio-inspector-title-group">
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseSelection}
            title="Deselect component"
          >
            <ArrowLeft size={16} />
          </Button>
          <h3 className="studio-inspector-title">Component {numLabel}</h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Button
            variant="ghost"
            size="icon"
            onClick={onPrevComponent}
            disabled={totalComponents <= 1}
            title="Previous component"
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onNextComponent}
            disabled={totalComponents <= 1}
            title="Next component"
          >
            <ChevronRight size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onDuplicate}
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
            <img src={component.imageUrl} alt={component.title} />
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
            value={component.title || ''}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </div>

        <div className="admin-field">
          <label className="admin-label">Category</label>
          <input
            type="text"
            list="studio-category-list"
            className="admin-input"
            value={component.category || ''}
            onChange={(e) => onChange({ category: e.target.value })}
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
            value={component.shortDescription || ''}
            onChange={(e) => onChange({ shortDescription: e.target.value })}
          />
        </div>

        <Accordion
          title="Key Features"
          count={features.length}
          open={openFeatures}
          onToggle={() => setOpenFeatures((v) => !v)}
        >
          {features.map((feat) => (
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
          count={specifications.length}
          open={openSpecs}
          onToggle={() => setOpenSpecs((v) => !v)}
        >
          {specifications.map((spec) => (
            <div key={spec.id} className="admin-kv-row">
              <input
                type="text"
                className="admin-input"
                placeholder="Key"
                value={spec.key}
                onChange={(e) => updateSpec(spec.id, 'key', e.target.value)}
              />
              <input
                type="text"
                className="admin-input"
                placeholder="Value"
                value={spec.value}
                onChange={(e) => updateSpec(spec.id, 'value', e.target.value)}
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
              onChange={(e) =>
                onChange({
                  applications: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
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
              onChange={(e) =>
                onChange({
                  connectedSystems: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <div className="admin-field">
            <label className="admin-label">Detailed Description</label>
            <textarea
              className="admin-textarea"
              value={component.detailedDescription || ''}
              onChange={(e) =>
                onChange({ detailedDescription: e.target.value })
              }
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
            onClick={() => onConfirmHotspot && onConfirmHotspot(component)}
          >
            <Check size={16} />
            <span>Add Hotspot</span>
          </Button>
        </div>
      </div>
    </aside>
  );
}
