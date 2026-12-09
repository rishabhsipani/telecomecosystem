import React, { useState, useMemo } from 'react';
import { Upload, AlertCircle } from 'lucide-react';
import { Button, Badge, Dialog } from './ui';

const TARGET_FIELDS = [
  { key: 'title', label: 'Component Title *' },
  { key: 'category', label: 'Category' },
  { key: 'shortDescription', label: 'Short Description' },
  { key: 'detailedDescription', label: 'Detailed Description' },
  { key: 'x', label: 'X Coordinate (%)' },
  { key: 'y', label: 'Y Coordinate (%)' },
  { key: 'features', label: 'Features (| or ; separated)' },
  { key: 'specs', label: 'Specs (Key:Value; Key:Value)' },
  { key: 'connectedSystems', label: 'Connected Systems (comma/pipe)' },
];

function parseCsvText(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

function autoMapHeaders(headers) {
  const mapping = {};
  const lower = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const aliases = {
    title: ['title', 'name', 'component', 'componenttitle', 'componentname'],
    category: ['category', 'type', 'group', 'segment'],
    shortDescription: ['shortdescription', 'description', 'summary', 'desc'],
    detailedDescription: ['detaileddescription', 'details', 'purpose', 'fulltext'],
    x: ['x', 'xpos', 'xcoord', 'left', 'xpercent', 'hotspotx'],
    y: ['y', 'ypos', 'ycoord', 'top', 'ypercent', 'hotspoty'],
    features: ['features', 'applications', 'keyapplications', 'componentfeatures'],
    specs: ['specs', 'specifications', 'technicalspecifications'],
    connectedSystems: ['connectedsystems', 'connections', 'links'],
  };

  Object.entries(aliases).forEach(([field, list]) => {
    const idx = lower.findIndex((h) => list.includes(h));
    if (idx !== -1) mapping[field] = headers[idx];
  });
  return mapping;
}

export default function CsvImportModal({ onClose, onConfirmImport, onConfirm }) {
  const [headers, setHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvText(String(reader.result || ''));
      if (parsed.length < 2) {
        setError('CSV must contain a header row and at least one data row.');
        return;
      }
      const hdrs = parsed[0];
      setHeaders(hdrs);
      setRawRows(parsed.slice(1));
      setMapping(autoMapHeaders(hdrs));
      setEdits({});
      setError('');
    };
    reader.readAsText(file);
  };

  const previewRecords = useMemo(() => {
    return rawRows.map((row, rowIdx) => {
      const getVal = (field) => {
        if (edits[rowIdx]?.[field] !== undefined) return edits[rowIdx][field];
        const colName = mapping[field];
        if (!colName) return '';
        const colIdx = headers.indexOf(colName);
        return colIdx >= 0 ? row[colIdx] || '' : '';
      };

      const title = getVal('title');
      const rawX = getVal('x');
      const rawY = getVal('y');
      const xNum = rawX === '' ? null : Number(rawX);
      const yNum = rawY === '' ? null : Number(rawY);
      const hasCoords =
        xNum !== null &&
        yNum !== null &&
        !Number.isNaN(xNum) &&
        !Number.isNaN(yNum) &&
        xNum >= 0 &&
        xNum <= 100 &&
        yNum >= 0 &&
        yNum <= 100;

      const invalidCoords = (rawX !== '' || rawY !== '') && !hasCoords;

      return {
        rowIdx,
        title,
        category: getVal('category') || 'General',
        shortDescription: getVal('shortDescription'),
        detailedDescription: getVal('detailedDescription'),
        rawX,
        rawY,
        x: hasCoords ? xNum : null,
        y: hasCoords ? yNum : null,
        mapped: hasCoords,
        invalidCoords,
        missingTitle: !title.trim(),
        features: getVal('features'),
        specs: getVal('specs'),
        connectedSystems: getVal('connectedSystems'),
      };
    });
  }, [rawRows, headers, mapping, edits]);

  const handleCellEdit = (rowIdx, field, val) => {
    setEdits((prev) => ({
      ...prev,
      [rowIdx]: { ...(prev[rowIdx] || {}), [field]: val },
    }));
  };

  const handleConfirm = () => {
    const valid = previewRecords.filter((r) => !r.missingTitle);
    if (valid.length === 0) {
      setError('No valid rows with a Component Title to import.');
      return;
    }
    const callback = onConfirmImport || onConfirm;
    if (callback) callback(valid);
  };

  const validCount = previewRecords.filter((r) => !r.missingTitle).length;

  return (
    <Dialog
      title="Bulk Import Components (CSV)"
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={previewRecords.length === 0}
            onClick={handleConfirm}
          >
            Import {validCount} Components
          </Button>
        </>
      }
    >
      {error && (
        <div className="admin-error-banner">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          border: '1.5px dashed #cbd5e1',
          borderRadius: 10,
          padding: 18,
          background: '#f8fafc',
          cursor: 'pointer',
          marginBottom: 16,
          fontSize: 13,
          fontWeight: 500,
          color: '#334155',
        }}
      >
        <input type="file" accept=".csv,text/csv" onChange={handleFile} hidden />
        <Upload size={16} style={{ color: '#2563eb' }} />
        <span>
          {headers.length
            ? `Loaded ${rawRows.length} rows (${headers.length} columns) — click to replace CSV`
            : 'Click to select a .csv file'}
        </span>
      </label>

      {headers.length > 0 && (
        <>
          <div className="csv-map-grid" style={{ marginBottom: 16 }}>
            {TARGET_FIELDS.map((tf) => (
              <div key={tf.key} className="csv-map-row">
                <span className="csv-map-field">{tf.label}</span>
                <select
                  className="admin-select-sm"
                  value={mapping[tf.key] || ''}
                  onChange={(e) =>
                    setMapping((m) => ({ ...m, [tf.key]: e.target.value }))
                  }
                >
                  <option value="">— Ignore —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="admin-table-wrap" style={{ maxHeight: 280 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>X (%)</th>
                  <th>Y (%)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {previewRecords.map((rec) => (
                  <tr key={rec.rowIdx}>
                    <td>
                      <input
                        type="text"
                        className="admin-input-sm"
                        style={{ width: '100%' }}
                        value={rec.title}
                        onChange={(e) =>
                          handleCellEdit(rec.rowIdx, 'title', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="admin-input-sm"
                        style={{ width: '100%' }}
                        value={rec.category}
                        onChange={(e) =>
                          handleCellEdit(rec.rowIdx, 'category', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="admin-input-sm"
                        style={{ width: 72 }}
                        value={rec.rawX}
                        placeholder="—"
                        onChange={(e) =>
                          handleCellEdit(rec.rowIdx, 'x', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        className="admin-input-sm"
                        style={{ width: 72 }}
                        value={rec.rawY}
                        placeholder="—"
                        onChange={(e) =>
                          handleCellEdit(rec.rowIdx, 'y', e.target.value)
                        }
                      />
                    </td>
                    <td>
                      {rec.missingTitle ? (
                        <Badge variant="danger">Missing title</Badge>
                      ) : rec.invalidCoords ? (
                        <Badge variant="warning">Invalid coords</Badge>
                      ) : rec.mapped ? (
                        <Badge variant="success">Mapped</Badge>
                      ) : (
                        <Badge variant="warning">Unmapped</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Dialog>
  );
}
