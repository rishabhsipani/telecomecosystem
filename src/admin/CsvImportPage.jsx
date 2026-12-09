import React, { useState, useRef, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  BookOpen,
  CheckCircle2,
  Search,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Check,
} from 'lucide-react';
import { uid } from './ecosystemStore';
import { Button, Card, Badge, PageHeader } from './ui';

const IMPORT_HISTORY_KEY = 'ecosystem_studio_csv_imports_v1';

const TEMPLATE_HEADERS = [
  'ecosystem_id',
  'ecosystem_title',
  'ecosystem_description',
  'ecosystem_short_description',
  'ecosystem_image_url',
  'ecosystem_thumbnail_url',
  'ecosystem_status',
  'ecosystem_category',
  'ecosystem_tags',
  'component_id',
  'component_title',
  'component_category',
  'component_short_description',
  'component_description',
  'component_image_url',
  'component_gallery',
  'component_icon',
  'component_status',
  'component_tags',
  'hotspot_id',
  'hotspot_x',
  'hotspot_y',
  'hotspot_type',
  'hotspot_label',
  'hotspot_description',
  'hotspot_visible',
  'hotspot_order',
  'component_features',
  'component_feature_descriptions',
  'technical_specifications',
  'applications',
  'related_components',
  'seo_title',
  'seo_description',
  'created_by',
  'last_updated',
];

const REQUIRED_FIELDS = ['ecosystem_id'];

const SAMPLE_ROWS = [
  [
    'telecom-ecosystem',
    'Telecom Ecosystem',
    'End-to-end interactive visualization of national telecom infrastructure.',
    'End-to-end telecom ecosystem',
    'telecom-ecosystem.jpg',
    'telecom-ecosystem.jpg',
    'published',
    'Telecommunications',
    'telecom|5g|satellite',
    'insat-gsat',
    'INSAT / GSAT Satellite',
    'Space & Satellite',
    'Geostationary communication satellite providing wide-area coverage.',
    'Operates C, Ku, and Ka-band transponders at 35,786 km altitude.',
    'INSAT _ GSAT Satellite.webp',
    'INSAT _ GSAT Satellite.webp|space.jpg',
    'satellite',
    'published',
    'satellite|geo|broadcast',
    'hs-insat-gsat',
    '24.5',
    '14.2',
    'point',
    'INSAT / GSAT',
    'Geostationary satellite link',
    'true',
    '1',
    'Wide-Area Coverage|C/Ku/Ka Transponders|Disaster Recovery',
    'Pan-India footprint|Multi-band relay|Emergency backhaul',
    'Orbit:Geostationary (35,786 km)|Frequency:C / Ku / Ka-Band',
    'DTH & TV Broadcasting|Remote VSAT Connectivity',
    'earth-station|core-network',
    'INSAT / GSAT Satellite — Telecom Ecosystem',
    'Geostationary satellite infrastructure overview.',
    'Rishabh Sipani',
    '2026-12-09T10:00:00Z',
  ],
  [
    'telecom-ecosystem',
    'Telecom Ecosystem',
    'End-to-end interactive visualization of national telecom infrastructure.',
    'End-to-end telecom ecosystem',
    'telecom-ecosystem.jpg',
    'telecom-ecosystem.jpg',
    'published',
    'Telecommunications',
    'telecom|5g|satellite',
    'mobile-network',
    'Mobile Network Tower',
    'Mobile & Core Infrastructure',
    'Macro cellular base station delivering 4G LTE and 5G NR coverage.',
    'Connects user equipment to the national core via fiber and microwave.',
    'tower.jpg',
    'tower.jpg',
    'tower',
    'published',
    '5g|4g|ran',
    'hs-mobile-network',
    '61.4',
    '54.8',
    'point',
    'Mobile Tower',
    '5G/4G RAN site',
    'true',
    '2',
    '5G NR & 4G LTE|Massive MIMO|Fiber Backhaul',
    'High-capacity radio|Beamforming antennas|Low-latency backhaul',
    'Spectrum:700 MHz – 3.5 GHz|Backhaul:Optical Fiber / Microwave',
    'Mobile Broadband|VoLTE & VoNR|IoT Connectivity',
    'core-network|fiber-backbone',
    'Mobile Network Tower — Telecom Ecosystem',
    'Cellular RAN tower infrastructure.',
    'Rishabh Sipani',
    '2026-12-09T10:00:00Z',
  ],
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
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function loadImportHistory() {
  try {
    const raw = localStorage.getItem(IMPORT_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function CsvImportPage({ onApplyBulkImport }) {
  const [step, setStep] = useState(1); // 1 | 2 | 3 | 4
  const [fileInfo, setFileInfo] = useState(null);
  const [headers, setHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [skippedRows, setSkippedRows] = useState(() => new Set());
  const [importResult, setImportResult] = useState(null);
  const [history, setHistory] = useState(() => loadImportHistory());
  const [historySearch, setHistorySearch] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef(null);

  const downloadTemplate = () => {
    const lines = [
      TEMPLATE_HEADERS.map(escapeCsvCell).join(','),
      ...SAMPLE_ROWS.map((r) => r.map(escapeCsvCell).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecosystem_studio_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseCsvText(text);
      if (parsed.length < 2) {
        setFileInfo({
          name: file.name,
          size: file.size,
          status: 'error',
          message: 'CSV must contain a header row and at least one data row.',
        });
        return;
      }
      const hdrs = parsed[0];
      const dataRows = parsed.slice(1);
      const autoMap = {};
      TEMPLATE_HEADERS.forEach((field) => {
        const idx = hdrs.findIndex(
          (h) => h.toLowerCase().trim() === field.toLowerCase()
        );
        if (idx >= 0) autoMap[field] = hdrs[idx];
      });
      setHeaders(hdrs);
      setRawRows(dataRows);
      setMapping(autoMap);
      setSkippedRows(new Set());
      setFileInfo({
        name: file.name,
        size: file.size,
        status: 'ready',
        rowCount: dataRows.length,
      });
      setStep(2);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const mappedRecords = useMemo(() => {
    const headerIndex = new Map();
    headers.forEach((h, i) => headerIndex.set(h, i));

    return rawRows.map((row, rowIdx) => {
      const rec = { _rowIdx: rowIdx };
      TEMPLATE_HEADERS.forEach((field) => {
        const mappedCol = mapping[field];
        const idx = mappedCol ? headerIndex.get(mappedCol) : undefined;
        rec[field] = idx !== undefined ? row[idx] ?? '' : '';
      });

      const errors = [];
      const warnings = [];
      if (!rec.ecosystem_id) errors.push('Missing ecosystem_id');
      if (rec.hotspot_x !== '') {
        const x = Number(rec.hotspot_x);
        if (Number.isNaN(x) || x < 0 || x > 100) {
          errors.push('Invalid hotspot_x (0–100)');
        }
      }
      if (rec.hotspot_y !== '') {
        const y = Number(rec.hotspot_y);
        if (Number.isNaN(y) || y < 0 || y > 100) {
          errors.push('Invalid hotspot_y (0–100)');
        }
      }
      if (rec.component_id && !rec.component_image_url) {
        warnings.push('No component_image_url');
      }
      return { ...rec, errors, warnings };
    });
  }, [rawRows, headers, mapping]);

  const missingRequired = REQUIRED_FIELDS.filter((f) => !mapping[f]);

  const summary = useMemo(() => {
    const ecoIds = new Set();
    const compIds = new Set();
    let hotspotCount = 0;
    let errorCount = 0;
    mappedRecords.forEach((r) => {
      if (skippedRows.has(r._rowIdx)) return;
      if (r.errors.length > 0) errorCount += 1;
      if (r.ecosystem_id) ecoIds.add(r.ecosystem_id);
      if (r.component_id || r.component_title) {
        compIds.add(r.component_id || `${r.ecosystem_id}-${r._rowIdx}`);
      }
      if (r.hotspot_x !== '' && r.hotspot_y !== '') hotspotCount += 1;
    });
    return {
      ecosystems: ecoIds.size,
      components: compIds.size,
      hotspots: hotspotCount,
      errors: errorCount,
    };
  }, [mappedRecords, skippedRows]);

  const runImport = () => {
    const validRows = mappedRecords.filter(
      (r) => !skippedRows.has(r._rowIdx) && r.errors.length === 0
    );
    const failedRows = mappedRecords.filter(
      (r) => !skippedRows.has(r._rowIdx) && r.errors.length > 0
    );
    const skippedCount = skippedRows.size;

    const result = onApplyBulkImport(validRows);
    const entry = {
      id: uid('imp'),
      fileName: fileInfo?.name || 'import.csv',
      importType: 'Bulk CSV',
      totalRecords: mappedRecords.length,
      successCount: validRows.length,
      failedCount: failedRows.length,
      skippedCount,
      status: failedRows.length === 0 ? 'Completed' : 'Partial',
      importedOn: new Date().toISOString(),
      importedBy: 'Rishabh Sipani',
      failedRows,
      details: result,
    };

    const nextHistory = [entry, ...history].slice(0, 20);
    setHistory(nextHistory);
    try {
      localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // ignore storage errors
    }
    setImportResult(entry);
    setStep(4);
  };

  const downloadErrorReport = (failedRows, fileName = 'import_errors.csv') => {
    const lines = [
      ['Row', 'ecosystem_id', 'component_id', 'Errors'].join(','),
      ...failedRows.map((r) =>
        [
          r._rowIdx + 2,
          escapeCsvCell(r.ecosystem_id),
          escapeCsvCell(r.component_id),
          escapeCsvCell(r.errors.join('; ')),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredHistory = history.filter(
    (h) =>
      !historySearch.trim() ||
      h.fileName.toLowerCase().includes(historySearch.trim().toLowerCase())
  );

  return (
    <div className="admin-page">
      <PageHeader
        title="CSV Import"
        description="Bulk import or update ecosystems, components and hotspots using a CSV file"
        actions={
          <Button variant="secondary" onClick={downloadTemplate}>
            <Download size={15} />
            <span>Download Template</span>
          </Button>
        }
      />

      <div className="csv-top-grid">
        <Card style={{ padding: 22 }}>
          <div className="csv-stepper">
            {[
              { n: 1, label: 'Upload File' },
              { n: 2, label: 'Map Columns' },
              { n: 3, label: 'Review Data' },
              { n: 4, label: 'Import' },
            ].map((s) => (
              <div
                key={s.n}
                className={`csv-step ${step === s.n ? 'active' : ''} ${
                  step > s.n ? 'done' : ''
                }`}
              >
                <span className="csv-step-num">
                  {step > s.n ? <Check size={13} strokeWidth={2.5} /> : s.n}
                </span>
                <span className="csv-step-label">{s.label}</span>
              </div>
            ))}
          </div>

          {step === 1 && (
            <div>
              <div
                className={`csv-dropzone ${isDragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
              >
                <div className="csv-drop-icon">
                  <FileSpreadsheet size={22} />
                </div>
                <h3 style={{ margin: '6px 0 4px', fontSize: 16 }}>
                  Upload CSV File
                </h3>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: '#64748b' }}>
                  Drag and drop your UTF-8 CSV file here, or click to browse
                </p>
                <Button
                  variant="primary"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload size={15} />
                  <span>Choose File</span>
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </div>

              {fileInfo?.status === 'error' && (
                <div className="admin-error-banner" style={{ marginTop: 12 }}>
                  <AlertCircle size={16} />
                  <span>{fileInfo.message}</span>
                </div>
              )}

              <div className="csv-info-banner">
                <span>
                  Use our CSV template to ensure correct column format and data
                  structure.
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  style={{ color: '#2563eb' }}
                  onClick={downloadTemplate}
                >
                  Download Template
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <div style={{ fontSize: 13, color: '#475569' }}>
                  File: <strong>{fileInfo?.name}</strong> (
                  {Math.round((fileInfo?.size || 0) / 1024)} KB •{' '}
                  {rawRows.length} rows)
                </div>
                {missingRequired.length > 0 && (
                  <Badge variant="warning">
                    Missing required: {missingRequired.join(', ')}
                  </Badge>
                )}
              </div>

              <div className="csv-map-grid">
                {TEMPLATE_HEADERS.slice(0, 16).map((field) => (
                  <div key={field} className="csv-map-row">
                    <span className="csv-map-field">
                      {field}
                      {REQUIRED_FIELDS.includes(field) && ' *'}
                    </span>
                    <select
                      className="admin-select-sm"
                      value={mapping[field] || ''}
                      onChange={(e) =>
                        setMapping((m) => ({ ...m, [field]: e.target.value }))
                      }
                    >
                      <option value="">— Skip —</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 16,
                }}
              >
                <Button variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </Button>
                <Button
                  variant="primary"
                  disabled={missingRequired.length > 0}
                  onClick={() => setStep(3)}
                >
                  <span>Review Data</span>
                  <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="csv-summary-bar">
                <span>
                  Ecosystems: <strong>{summary.ecosystems}</strong>
                </span>
                <span>
                  Components: <strong>{summary.components}</strong>
                </span>
                <span>
                  Hotspots: <strong>{summary.hotspots}</strong>
                </span>
                <span>
                  Errors:{' '}
                  <strong
                    style={{
                      color: summary.errors > 0 ? '#dc2626' : '#16a34a',
                    }}
                  >
                    {summary.errors}
                  </strong>
                </span>
              </div>

              <div className="admin-table-wrap" style={{ maxHeight: 280 }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Skip</th>
                      <th>Row</th>
                      <th>Ecosystem ID</th>
                      <th>Component</th>
                      <th>Hotspot (X, Y)</th>
                      <th>Validation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mappedRecords.map((r) => {
                      const isSkipped = skippedRows.has(r._rowIdx);
                      return (
                        <tr
                          key={r._rowIdx}
                          style={{ opacity: isSkipped ? 0.45 : 1 }}
                        >
                          <td>
                            <input
                              type="checkbox"
                              checked={isSkipped}
                              onChange={() =>
                                setSkippedRows((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(r._rowIdx)) next.delete(r._rowIdx);
                                  else next.add(r._rowIdx);
                                  return next;
                                })
                              }
                            />
                          </td>
                          <td>{r._rowIdx + 2}</td>
                          <td>{r.ecosystem_id || '—'}</td>
                          <td>{r.component_title || r.component_id || '—'}</td>
                          <td>
                            {r.hotspot_x !== '' && r.hotspot_y !== ''
                              ? `${r.hotspot_x}%, ${r.hotspot_y}%`
                              : 'Unmapped'}
                          </td>
                          <td>
                            {r.errors.length > 0 ? (
                              <Badge variant="danger">
                                {r.errors.join(', ')}
                              </Badge>
                            ) : r.warnings.length > 0 ? (
                              <Badge variant="warning">
                                {r.warnings.join(', ')}
                              </Badge>
                            ) : (
                              <Badge variant="success">Valid</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 16,
                }}
              >
                <Button variant="secondary" onClick={() => setStep(2)}>
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </Button>
                <Button variant="primary" onClick={runImport}>
                  Run Import
                </Button>
              </div>
            </div>
          )}

          {step === 4 && importResult && (
            <div style={{ textAlign: 'center', padding: '18px 8px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  padding: 12,
                  borderRadius: 999,
                  background: '#dcfce7',
                  color: '#16a34a',
                  marginBottom: 10,
                }}
              >
                <CheckCircle2 size={24} />
              </div>
              <h3 style={{ margin: '0 0 6px' }}>Import Complete</h3>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
                {importResult.successCount} imported •{' '}
                {importResult.skippedCount} skipped • {importResult.failedCount}{' '}
                failed
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                {importResult.failedCount > 0 && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      downloadErrorReport(importResult.failedRows)
                    }
                  >
                    <Download size={15} />
                    <span>Download Error Report</span>
                  </Button>
                )}
                <Button
                  variant="primary"
                  onClick={() => {
                    setStep(1);
                    setFileInfo(null);
                    setRawRows([]);
                  }}
                >
                  Import Another File
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Right: Import Guidelines */}
        <Card style={{ padding: 20 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <BookOpen size={16} style={{ color: '#2563eb' }} />
            <h3 className="overview-card-title">Import Guidelines</h3>
          </div>
          <ul className="csv-guidelines-list">
            <li>Use the provided CSV template for the correct format</li>
            <li>You can import Components, Hotspots or Ecosystems</li>
            <li>Update existing records using the same Component ID</li>
            <li>Separate multiple features, tags and images with |</li>
            <li>Supported format: .csv (UTF-8)</li>
          </ul>
          <Button
            variant="secondary"
            style={{ width: '100%', marginTop: 14 }}
            onClick={downloadTemplate}
          >
            <Download size={14} />
            <span>Download CSV Template</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            style={{ width: '100%', marginTop: 6, color: '#2563eb' }}
            onClick={() => setShowGuide((g) => !g)}
          >
            {showGuide ? 'Hide Field Guide' : 'View Field Guide'}
          </Button>

          {showGuide && (
            <div className="csv-field-guide">
              <p>
                <strong>Required:</strong> <code>ecosystem_id</code>
              </p>
              <p>
                <strong>Coordinates:</strong> <code>hotspot_x</code>,{' '}
                <code>hotspot_y</code> (0–100%)
              </p>
              <p>
                <strong>Upsert:</strong> Matching <code>component_id</code>{' '}
                updates existing records.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* Recent Imports Table */}
      <Card style={{ marginTop: 24 }}>
        <div className="overview-card-header">
          <h2 className="overview-card-title">Recent Imports</h2>
          <div className="admin-search-wrap">
            <Search size={14} className="admin-search-icon" />
            <input
              type="search"
              className="admin-search-input"
              placeholder="Search imports..."
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
            />
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>#</th>
                <th>File Name</th>
                <th>Import Type</th>
                <th>Records</th>
                <th>Status</th>
                <th>Imported On</th>
                <th>Imported By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((item, idx) => (
                <tr key={item.id}>
                  <td style={{ color: '#64748b', fontWeight: 600 }}>
                    {String(idx + 1).padStart(2, '0')}
                  </td>
                  <td style={{ fontWeight: 600 }}>{item.fileName}</td>
                  <td>
                    <Badge variant="primary">{item.importType}</Badge>
                  </td>
                  <td>{item.totalRecords}</td>
                  <td>
                    <Badge
                      variant={
                        item.status === 'Completed' ? 'success' : 'warning'
                      }
                    >
                      {item.status}
                    </Badge>
                  </td>
                  <td style={{ color: '#64748b', fontSize: 12 }}>
                    {new Date(item.importedOn).toLocaleString()}
                  </td>
                  <td style={{ color: '#475569' }}>{item.importedBy}</td>
                  <td>
                    {item.failedRows?.length > 0 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          downloadErrorReport(
                            item.failedRows,
                            `${item.fileName}_errors.csv`
                          )
                        }
                        title="Download error report"
                      >
                        <Download size={14} />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredHistory.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      textAlign: 'center',
                      padding: 24,
                      color: '#64748b',
                    }}
                  >
                    No imports yet. Upload a CSV file above to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
