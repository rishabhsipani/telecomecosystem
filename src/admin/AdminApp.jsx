import React, { useState, useCallback, useEffect } from 'react';
import {
  LayoutDashboard,
  Layers,
  Blocks,
  FileSpreadsheet,
  Images,
  Settings,
  LogOut,
  Share2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  loadStore,
  saveStore,
  uid,
  buildViewerData,
} from './ecosystemStore';
import { Button, Dialog } from './ui';
import AdminDashboard from './AdminDashboard';
import ComponentsPage from './ComponentsPage';
import CsvImportPage from './CsvImportPage';
import MediaLibraryPage from './MediaLibraryPage';
import SettingsPage from './SettingsPage';
import { loadSettings, saveSettings } from './settingsStore';
import {
  api,
  isBackendEnabled,
  getAccessToken,
  setAccessToken,
} from './apiClient';
import HotspotMapper from './HotspotMapper';
import EcosystemViewer from '../components/EcosystemViewer';
import '../styles/admin.css';

const ADMIN_AUTH_KEY = 'ecosystem_studio_auth_v1';

function mapBackendToStore(ecosystemsRes, componentsRes, mediaRes) {
  const ecosystems = (ecosystemsRes?.ecosystems || []).map((e) => ({
    id: e.id,
    name: e.name,
    description: e.description || e.short_description || '',
    imageUrl: e.image_url || '',
    imageWidth: e.image_width || 1672,
    imageHeight: e.image_height || 941,
    status: e.status || 'draft',
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  }));

  const components = [];
  const features = [];
  const specifications = [];

  (componentsRes?.components || []).forEach((c) => {
    const hsList = c.hotspots || [];
    const primaryHs = hsList[0] || null;
    const ecoId = primaryHs?.ecosystem_id || ecosystems[0]?.id || '';
    components.push({
      id: c.id,
      ecosystemId: ecoId,
      linkedEcosystemIds: hsList.map((h) => h.ecosystem_id),
      title: c.title,
      category: c.category || 'General',
      shortDescription: c.short_description || '',
      detailedDescription: c.detailed_description || '',
      imageUrl: c.image_url || '',
      x: primaryHs?.x !== null && primaryHs?.x !== undefined ? Number(primaryHs.x) : null,
      y: primaryHs?.y !== null && primaryHs?.y !== undefined ? Number(primaryHs.y) : null,
      mapped: Boolean(primaryHs?.mapped),
      order: primaryHs?.display_order || 1,
      visible: c.status !== 'draft',
      applications: c.applications || [],
      connectedSystems: c.connected_systems || [],
      externalLinks: c.external_links || [],
      updatedAt: c.updated_at,
    });

    (c.component_features || []).forEach((f) => {
      features.push({
        id: f.id,
        componentId: c.id,
        text: f.title || '',
        order: f.display_order || 1,
      });
    });

    (c.component_specifications || []).forEach((s) => {
      specifications.push({
        id: s.id,
        componentId: c.id,
        key: s.spec_key || '',
        value: s.spec_value || '',
        order: s.display_order || 1,
      });
    });
  });

  const media = (mediaRes?.media || []).map((m) => ({
    id: m.id,
    name: m.name,
    url: m.url,
    type: m.media_type || 'image',
    format: m.format || 'JPG',
    size: m.size_bytes || 0,
    ecosystemId: m.ecosystem_id || '',
    componentId: m.component_id || '',
    createdAt: m.created_at,
  }));

  return { ecosystems, components, features, specifications, media };
}

export default function AdminApp({ onExitAdmin }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      if (isBackendEnabled() && !getAccessToken()) return false;
      return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [loginUser, setLoginUser] = useState(
    isBackendEnabled() ? '' : 'rishabh'
  );
  const [loginPass, setLoginPass] = useState(
    isBackendEnabled() ? '' : '123456789'
  );
  const [loginError, setLoginError] = useState('');
  const [store, setStore] = useState(() =>
    isBackendEnabled()
      ? { ecosystems: [], components: [], features: [], specifications: [], media: [] }
      : loadStore()
  );
  const [settings, setSettings] = useState(() => loadSettings());
  const [view, setView] = useState(
    () => settings.general?.defaultLandingPage || 'dashboard'
  ); // 'dashboard' | 'editor' | 'preview' | 'components' | 'csv-import' | 'media' | 'settings'
  const [activeEcosystemId, setActiveEcosystemId] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3200);
  }, []);

  const syncFromBackend = useCallback(async () => {
    if (!isBackendEnabled() || !getAccessToken()) return;
    try {
      const [ecosRes, compsRes, mediaRes] = await Promise.all([
        api.listEcosystems(),
        api.listComponents(),
        api.listMedia(),
      ]);
      const mapped = mapBackendToStore(ecosRes, compsRes, mediaRes);
      setStore(mapped);
    } catch (err) {
      if (String(err.message || '').includes('401')) {
        setAccessToken('');
        setIsAuthenticated(false);
      }
      showToast(err.message || 'Failed to load data from Supabase.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (isAuthenticated && isBackendEnabled()) {
      syncFromBackend();
    }
  }, [isAuthenticated, syncFromBackend]);

  const commitStore = useCallback(
    (updater, successMessage) => {
      setStore((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        const result = saveStore(next);
        if (!result.ok) {
          showToast(result.error || 'Failed to save changes.', 'error');
          return prev;
        }
        if (successMessage) {
          showToast(successMessage, 'success');
        }
        return next;
      });
    },
    [showToast]
  );

  const touchEcosystem = (ecosystems, ecosystemId) => {
    const now = new Date().toISOString();
    return ecosystems.map((eco) =>
      eco.id === ecosystemId ? { ...eco, updatedAt: now } : eco
    );
  };

  // Ecosystem CRUD
  const handleCreateEcosystem = async ({
    name,
    description,
    imageUrl,
    imageFile,
    imageWidth,
    imageHeight,
  }) => {
    if (isBackendEnabled()) {
      let uploadedUrl = imageUrl;
      if (imageFile) {
        const mediaRes = await api.uploadMedia(imageFile);
        if (!mediaRes?.media?.url) {
          throw new Error('Failed to upload ecosystem image to Supabase Storage.');
        }
        uploadedUrl = mediaRes.media.url;
      }
      const res = await api.createEcosystem({
        name,
        description,
        image_url: uploadedUrl,
        thumbnail_url: uploadedUrl,
        image_width: imageWidth || 1672,
        image_height: imageHeight || 941,
        status: settings.general?.defaultStatus || 'draft',
      });
      if (!res?.ecosystem?.id) {
        throw new Error('Failed to save ecosystem to Supabase.');
      }
      await syncFromBackend();
      setActiveEcosystemId(res.ecosystem.id);
      setView('editor');
      showToast(`Created "${res.ecosystem.name}" in Supabase`, 'success');
      return;
    }

    const now = new Date().toISOString();
    const newEco = {
      id: uid('eco'),
      name,
      description,
      imageUrl,
      imageWidth: imageWidth || 1672,
      imageHeight: imageHeight || 941,
      status: settings.general?.defaultStatus || 'draft',
      createdAt: now,
      updatedAt: now,
    };
    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: [newEco, ...prev.ecosystems],
      }),
      `Created "${name}"`
    );
    setActiveEcosystemId(newEco.id);
    setView('editor');
  };

  const handleUpdateEcosystem = async (ecosystemId, patch) => {
    if (isBackendEnabled()) {
      try {
        let nextImageUrl = patch.imageUrl;
        if (patch.imageFile) {
          const mediaRes = await api.uploadMedia(patch.imageFile, {
            ecosystemId,
          });
          if (mediaRes?.media?.url) {
            nextImageUrl = mediaRes.media.url;
          }
        }
        const dbPatch = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (nextImageUrl !== undefined) {
          dbPatch.image_url = nextImageUrl;
          dbPatch.thumbnail_url = nextImageUrl;
        }
        if (patch.imageWidth !== undefined) dbPatch.image_width = patch.imageWidth;
        if (patch.imageHeight !== undefined) dbPatch.image_height = patch.imageHeight;
        if (Object.keys(dbPatch).length > 0) {
          await api.updateEcosystem(ecosystemId, dbPatch);
        }
        await syncFromBackend();
        showToast('Ecosystem updated in Supabase', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to update ecosystem.', 'error');
      }
      return;
    }

    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: prev.ecosystems.map((eco) =>
          eco.id === ecosystemId
            ? { ...eco, ...patch, updatedAt: new Date().toISOString() }
            : eco
        ),
      }),
      'Ecosystem updated'
    );
  };

  const handleDeleteEcosystem = (ecosystemId) => {
    const target = store.ecosystems.find((e) => e.id === ecosystemId);
    if (!target) return;
    setConfirmState({
      title: 'Delete Ecosystem',
      message: `Are you sure you want to delete "${target.name}" and all of its components? This action cannot be undone.`,
      confirmLabel: 'Delete Ecosystem',
      onConfirm: async () => {
        if (isBackendEnabled()) {
          try {
            await api.deleteEcosystem(ecosystemId);
            await syncFromBackend();
            showToast(`Deleted "${target.name}"`, 'success');
          } catch (err) {
            showToast(err.message || 'Failed to delete ecosystem.', 'error');
          }
          if (activeEcosystemId === ecosystemId) {
            setActiveEcosystemId(null);
            setView('dashboard');
          }
          setConfirmState(null);
          return;
        }

        commitStore((prev) => {
          const removedCompIds = new Set(
            prev.components
              .filter((c) => c.ecosystemId === ecosystemId)
              .map((c) => c.id)
          );
          return {
            ecosystems: prev.ecosystems.filter((e) => e.id !== ecosystemId),
            components: prev.components.filter(
              (c) => c.ecosystemId !== ecosystemId
            ),
            features: prev.features.filter(
              (f) => !removedCompIds.has(f.componentId)
            ),
            specifications: prev.specifications.filter(
              (s) => !removedCompIds.has(s.componentId)
            ),
            media: prev.media.filter((m) => m.ecosystemId !== ecosystemId),
          };
        }, `Deleted "${target.name}"`);
        if (activeEcosystemId === ecosystemId) {
          setActiveEcosystemId(null);
          setView('dashboard');
        }
        setConfirmState(null);
      },
    });
  };

  // Component CRUD
  const handleAddHotspotAt = async (ecosystemId, x, y) => {
    const existingCount = store.components.filter(
      (c) => c.ecosystemId === ecosystemId
    ).length;

    if (isBackendEnabled()) {
      try {
        const res = await api.createComponent({
          title: `New Component ${existingCount + 1}`,
          category: 'General',
          status: 'published',
          ecosystem_id: ecosystemId,
          x,
          y,
        });
        await syncFromBackend();
        showToast('Hotspot saved to Supabase', 'success');
        return res?.component?.id || null;
      } catch (err) {
        showToast(err.message || 'Failed to add hotspot.', 'error');
        return null;
      }
    }

    const newComp = {
      id: uid('comp'),
      ecosystemId,
      title: `New Component ${existingCount + 1}`,
      category: 'General',
      shortDescription: '',
      detailedDescription: '',
      imageUrl: '',
      x,
      y,
      mapped: true,
      order: existingCount + 1,
      visible: true,
      applications: [],
      connectedSystems: [],
      externalLinks: [],
    };
    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: touchEcosystem(prev.ecosystems, ecosystemId),
        components: [...prev.components, newComp],
      }),
      'Hotspot added'
    );
    return newComp.id;
  };

  const handleCommitHotspotPosition = async (componentId, x, y) => {
    if (!isBackendEnabled()) return;
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    try {
      await api.upsertHotspot({
        ecosystem_id: comp.ecosystemId,
        component_id: componentId,
        x,
        y,
        visible: comp.visible !== false,
        display_order: comp.order || 1,
      });
    } catch (err) {
      showToast(err.message || 'Failed to save hotspot position.', 'error');
    }
  };

  const handlePlaceUnmapped = async (componentId, x, y) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    if (isBackendEnabled()) {
      try {
        await api.upsertHotspot({
          ecosystem_id: comp.ecosystemId,
          component_id: componentId,
          x,
          y,
          visible: comp.visible !== false,
          display_order: comp.order || 1,
        });
        await syncFromBackend();
        showToast(`Placed "${comp.title}" on map`, 'success');
      } catch (err) {
        showToast(err.message || 'Failed to place hotspot.', 'error');
      }
      return;
    }
    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
        components: prev.components.map((c) =>
          c.id === componentId ? { ...c, x, y, mapped: true } : c
        ),
      }),
      `Placed "${comp.title}" on canvas`
    );
  };

  const handleUpdateComponent = async (componentId, patch, options = {}) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;

    if (isBackendEnabled() && !options.localOnly) {
      try {
        let nextImageUrl = patch.imageUrl;
        if (patch.imageFile) {
          const mediaRes = await api.uploadMedia(patch.imageFile, {
            ecosystemId: comp.ecosystemId,
            componentId,
          });
          if (mediaRes?.media?.url) {
            nextImageUrl = mediaRes.media.url;
          }
        }
        const dbPatch = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.shortDescription !== undefined) {
          dbPatch.short_description = patch.shortDescription;
        }
        if (patch.detailedDescription !== undefined) {
          dbPatch.detailed_description = patch.detailedDescription;
        }
        if (nextImageUrl !== undefined) dbPatch.image_url = nextImageUrl;
        if (patch.visible !== undefined) {
          dbPatch.status = patch.visible ? 'published' : 'draft';
        }
        if (patch.applications !== undefined) {
          dbPatch.applications = patch.applications;
        }
        if (patch.connectedSystems !== undefined) {
          dbPatch.connected_systems = patch.connectedSystems;
        }

        if (Object.keys(dbPatch).length > 0) {
          await api.updateComponent(componentId, dbPatch);
        }
        if (patch.visible !== undefined || patch.order !== undefined) {
          await api.upsertHotspot({
            ecosystem_id: comp.ecosystemId,
            component_id: componentId,
            x: comp.x,
            y: comp.y,
            visible: patch.visible !== undefined ? patch.visible : comp.visible !== false,
            display_order: patch.order !== undefined ? patch.order : comp.order || 1,
          });
        }
        setStore((prev) => ({
          ...prev,
          components: prev.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  ...patch,
                  imageUrl: nextImageUrl !== undefined ? nextImageUrl : c.imageUrl,
                }
              : c
          ),
        }));
      } catch (err) {
        showToast(err.message || 'Failed to update component.', 'error');
      }
      return;
    }

    setStore((prev) => ({
      ...prev,
      ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
      components: prev.components.map((c) =>
        c.id === componentId ? { ...c, ...patch } : c
      ),
    }));
    if (!isBackendEnabled()) {
      commitStore((prev) => prev);
    }
  };

  const handleUpdateFeatures = async (componentId, nextFeatures) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    if (isBackendEnabled()) {
      try {
        await api.updateComponent(componentId, { features: nextFeatures });
      } catch (err) {
        showToast(err.message || 'Failed to save features.', 'error');
      }
    }
    setStore((prev) => ({
      ...prev,
      ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
      features: [
        ...prev.features.filter((f) => f.componentId !== componentId),
        ...nextFeatures,
      ],
    }));
    if (!isBackendEnabled()) commitStore((prev) => prev);
  };

  const handleUpdateSpecs = async (componentId, nextSpecs) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    if (isBackendEnabled()) {
      try {
        await api.updateComponent(componentId, { specifications: nextSpecs });
      } catch (err) {
        showToast(err.message || 'Failed to save specifications.', 'error');
      }
    }
    setStore((prev) => ({
      ...prev,
      ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
      specifications: [
        ...prev.specifications.filter((s) => s.componentId !== componentId),
        ...nextSpecs,
      ],
    }));
    if (!isBackendEnabled()) commitStore((prev) => prev);
  };

  const handleDuplicateComponent = async (componentId) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    if (isBackendEnabled()) {
      try {
        const res = await api.createComponent({
          title: `${comp.title} (Copy)`,
          category: comp.category,
          short_description: comp.shortDescription,
          detailed_description: comp.detailedDescription,
          image_url: comp.imageUrl,
          status: comp.visible !== false ? 'published' : 'draft',
          ecosystem_id: comp.ecosystemId,
          x: comp.mapped ? Math.min(96, comp.x + 2.5) : null,
          y: comp.mapped ? Math.min(96, comp.y + 2.5) : null,
        });
        await syncFromBackend();
        showToast(`Duplicated "${comp.title}"`, 'success');
        return res?.component?.id || null;
      } catch (err) {
        showToast(err.message || 'Failed to duplicate component.', 'error');
        return null;
      }
    }

    const newId = uid('comp');
    const existingCount = store.components.filter(
      (c) => c.ecosystemId === comp.ecosystemId
    ).length;
    const newComp = {
      ...comp,
      id: newId,
      title: `${comp.title} (Copy)`,
      x: comp.mapped ? Math.min(96, comp.x + 2.5) : null,
      y: comp.mapped ? Math.min(96, comp.y + 2.5) : null,
      order: existingCount + 1,
    };
    const compFeatures = store.features
      .filter((f) => f.componentId === componentId)
      .map((f) => ({ ...f, id: uid('feat'), componentId: newId }));
    const compSpecs = store.specifications
      .filter((s) => s.componentId === componentId)
      .map((s) => ({ ...s, id: uid('spec'), componentId: newId }));

    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
        components: [...prev.components, newComp],
        features: [...prev.features, ...compFeatures],
        specifications: [...prev.specifications, ...compSpecs],
      }),
      `Duplicated "${comp.title}"`
    );
    return newId;
  };

  const handleDeleteComponent = (componentId) => {
    const comp = store.components.find((c) => c.id === componentId);
    if (!comp) return;
    setConfirmState({
      title: 'Delete Component',
      message: `Delete "${comp.title}"? Its features and specifications will also be removed.`,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        if (isBackendEnabled()) {
          try {
            await api.deleteComponent(componentId);
            await syncFromBackend();
            showToast(`Deleted "${comp.title}"`, 'success');
          } catch (err) {
            showToast(err.message || 'Failed to delete component.', 'error');
          }
          setConfirmState(null);
          return;
        }
        commitStore(
          (prev) => ({
            ...prev,
            ecosystems: touchEcosystem(prev.ecosystems, comp.ecosystemId),
            components: prev.components.filter((c) => c.id !== componentId),
            features: prev.features.filter(
              (f) => f.componentId !== componentId
            ),
            specifications: prev.specifications.filter(
              (s) => s.componentId !== componentId
            ),
          }),
          `Deleted "${comp.title}"`
        );
        setConfirmState(null);
      },
    });
  };

  // CSV Bulk Import
  const handleImportCsv = (ecosystemId, rows) => {
    const existingCount = store.components.filter(
      (c) => c.ecosystemId === ecosystemId
    ).length;
    const newComps = [];
    const newFeatures = [];
    const newSpecs = [];

    rows.forEach((row, idx) => {
      const compId = uid('comp');
      const hasCoords =
        row.x !== null &&
        row.y !== null &&
        !Number.isNaN(row.x) &&
        !Number.isNaN(row.y);

      const parseList = (v) =>
        Array.isArray(v)
          ? v
          : typeof v === 'string'
            ? v
                .split(/[|;,]/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [];

      const parseSpecs = (v) =>
        Array.isArray(v)
          ? v
          : typeof v === 'string'
            ? v
                .split(/[|;]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .map((pair) => {
                  const [k, ...rest] = pair.split(':');
                  return { key: (k || '').trim(), value: rest.join(':').trim() };
                })
            : [];

      const featList = parseList(row.features);
      const specList = parseSpecs(row.specs);
      const appList = parseList(row.applications);
      const connList = parseList(row.connectedSystems);

      newComps.push({
        id: compId,
        ecosystemId,
        title: row.title || `Imported Component ${existingCount + idx + 1}`,
        category: row.category || 'General',
        shortDescription: row.shortDescription || '',
        detailedDescription: row.detailedDescription || '',
        imageUrl: row.imageUrl || '',
        x: hasCoords ? Math.max(0, Math.min(100, row.x)) : null,
        y: hasCoords ? Math.max(0, Math.min(100, row.y)) : null,
        mapped: hasCoords,
        order: existingCount + idx + 1,
        visible: true,
        applications: appList,
        connectedSystems: connList,
        externalLinks: [],
      });

      featList.forEach((text) => {
        newFeatures.push({
          id: uid('feat'),
          componentId: compId,
          text,
        });
      });

      specList.forEach((spec) => {
        newSpecs.push({
          id: uid('spec'),
          componentId: compId,
          key: spec.key,
          value: spec.value,
        });
      });
    });

    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: touchEcosystem(prev.ecosystems, ecosystemId),
        components: [...prev.components, ...newComps],
        features: [...prev.features, ...newFeatures],
        specifications: [...prev.specifications, ...newSpecs],
      }),
      `Imported ${newComps.length} component${newComps.length === 1 ? '' : 's'}`
    );
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (isBackendEnabled()) {
      try {
        const res = await api.login(loginUser.trim(), loginPass);
        if (res?.accessToken) {
          setAccessToken(res.accessToken);
          try {
            sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
          } catch {
            // ignore storage errors
          }
          setLoginError('');
          setIsAuthenticated(true);
          return;
        }
      } catch (err) {
        setLoginError(err.message || 'Authentication failed.');
        return;
      }
    }
    if (loginUser.trim() === 'rishabh' && loginPass === '123456789') {
      try {
        sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
      } catch {
        // ignore storage errors
      }
      setLoginError('');
      setIsAuthenticated(true);
    } else {
      setLoginError('Invalid username or password.');
    }
  };

  if (!isAuthenticated) {
    return (
      <div
        className="admin-root"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div className="ui-card" style={{ width: '100%', maxWidth: 400, padding: 28 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div className="studio-brand-icon">
              <Layers size={18} strokeWidth={2} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {settings.general?.platformName || 'Ecosystem Studio'}
              </h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>
                Admin Panel Login
              </p>
            </div>
          </div>

          {loginError && (
            <div className="admin-error-banner">
              <AlertCircle size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit}>
            <div className="admin-field">
              <label className="admin-label">Username</label>
              <input
                type="text"
                className="admin-input"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                autoFocus
              />
            </div>
            <div className="admin-field">
              <label className="admin-label">Password</label>
              <input
                type="password"
                className="admin-input"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              style={{ width: '100%', marginTop: 6 }}
            >
              Login
            </Button>
          </form>

          {onExitAdmin && (
            <Button
              variant="ghost"
              style={{ width: '100%', marginTop: 10 }}
              onClick={onExitAdmin}
            >
              <ArrowLeft size={15} />
              <span>Back to Ecosystem</span>
            </Button>
          )}
        </div>
      </div>
    );
  }

  const activeEcosystem =
    store.ecosystems.find((e) => e.id === activeEcosystemId) ||
    store.ecosystems[0] ||
    null;

  const handleShareLink = (ecosystemId) => {
    const url = `${window.location.origin}${window.location.pathname}?ecosystem=${encodeURIComponent(
      ecosystemId
    )}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast('Shareable link copied to clipboard', 'success'),
        () => showToast(`Share link: ${url}`, 'success')
      );
    } else {
      showToast(`Share link: ${url}`, 'success');
    }
  };

  // Live Preview
  if (view === 'preview' && activeEcosystemId) {
    const viewerData = buildViewerData(store, activeEcosystemId);
    return (
      <div className="admin-preview-shell">
        <div className="admin-preview-bar">
          <span className="admin-preview-badge">
            Live Preview — {activeEcosystem?.name || 'Ecosystem'}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleShareLink(activeEcosystemId)}
          >
            <Share2 size={14} />
            <span>Copy Share Link</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setView('editor')}
          >
            <ArrowLeft size={14} />
            <span>Back to Editor</span>
          </Button>
        </div>
        <EcosystemViewer ecosystemData={viewerData} />
      </div>
    );
  }

  const handleBulkUpdateComponents = (ids, patch) => {
    const idSet = new Set(ids);
    commitStore(
      (prev) => ({
        ...prev,
        components: prev.components.map((c) =>
          idSet.has(c.id) ? { ...c, ...patch } : c
        ),
      }),
      `Updated ${ids.length} component${ids.length === 1 ? '' : 's'}`
    );
  };

  const handleBulkDeleteComponents = (ids) => {
    const idSet = new Set(ids);
    setConfirmState({
      title: 'Delete Selected Components',
      message: `Delete ${ids.length} selected component${
        ids.length === 1 ? '' : 's'
      }? This action cannot be undone.`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        commitStore(
          (prev) => ({
            ...prev,
            components: prev.components.filter((c) => !idSet.has(c.id)),
            features: prev.features.filter((f) => !idSet.has(f.componentId)),
            specifications: prev.specifications.filter(
              (s) => !idSet.has(s.componentId)
            ),
          }),
          `Deleted ${ids.length} component${ids.length === 1 ? '' : 's'}`
        );
        setConfirmState(null);
      },
    });
  };

  const handleAddStandaloneComponent = (data) => {
    const ecoId = data.ecosystemId || store.ecosystems[0]?.id;
    const existingCount = store.components.filter(
      (c) => c.ecosystemId === ecoId
    ).length;
    const newComp = {
      id: uid('comp'),
      ecosystemId: ecoId,
      linkedEcosystemIds: data.linkedEcosystemIds || (ecoId ? [ecoId] : []),
      title: data.title,
      category: data.category || 'General',
      shortDescription: data.shortDescription || '',
      detailedDescription: '',
      imageUrl: data.imageUrl || '',
      x: null,
      y: null,
      mapped: false,
      order: existingCount + 1,
      visible: data.visible !== false,
      applications: [],
      connectedSystems: [],
      externalLinks: [],
      updatedAt: new Date().toISOString(),
    };
    commitStore(
      (prev) => ({
        ...prev,
        ecosystems: ecoId ? touchEcosystem(prev.ecosystems, ecoId) : prev.ecosystems,
        components: [...prev.components, newComp],
      }),
      `Added "${newComp.title}"`
    );
    return newComp.id;
  };

  const handleApplyBulkCsvImport = (rows) => {
    let createdCount = 0;
    let updatedCount = 0;
    commitStore((prev) => {
      const nextEcosystems = [...prev.ecosystems];
      const nextComponents = [...prev.components];
      let nextFeatures = [...prev.features];
      let nextSpecs = [...prev.specifications];
      const now = new Date().toISOString();

      rows.forEach((row) => {
        const ecoId = row.ecosystem_id;
        let eco = nextEcosystems.find((e) => e.id === ecoId);
        if (!eco) {
          eco = {
            id: ecoId,
            name: row.ecosystem_title || ecoId,
            description: row.ecosystem_description || row.ecosystem_short_description || '',
            imageUrl: row.ecosystem_image_url || nextEcosystems[0]?.imageUrl || '',
            imageWidth: 1672,
            imageHeight: 941,
            status: row.ecosystem_status || 'published',
            createdAt: now,
            updatedAt: now,
          };
          nextEcosystems.unshift(eco);
        } else {
          eco.updatedAt = now;
          if (row.ecosystem_title) eco.name = row.ecosystem_title;
          if (row.ecosystem_description) eco.description = row.ecosystem_description;
          if (row.ecosystem_status) eco.status = row.ecosystem_status;
        }

        if (!row.component_id && !row.component_title) return;

        const compId = row.component_id || uid('comp');
        const existingIdx = nextComponents.findIndex(
          (c) => c.id === compId && c.ecosystemId === ecoId
        );
        const hasCoords = row.hotspot_x !== '' && row.hotspot_y !== '';
        const xVal = hasCoords ? Number(row.hotspot_x) : null;
        const yVal = hasCoords ? Number(row.hotspot_y) : null;

        const compPatch = {
          id: compId,
          ecosystemId: ecoId,
          title: row.component_title || compId,
          category: row.component_category || 'General',
          shortDescription: row.component_short_description || '',
          detailedDescription: row.component_description || '',
          imageUrl: row.component_image_url || '',
          x: xVal,
          y: yVal,
          mapped: hasCoords,
          visible: row.component_status !== 'draft',
          order: Number(row.hotspot_order) || nextComponents.length + 1,
          applications: row.applications
            ? row.applications.split('|').map((s) => s.trim()).filter(Boolean)
            : [],
          updatedAt: now,
        };

        if (existingIdx >= 0) {
          nextComponents[existingIdx] = {
            ...nextComponents[existingIdx],
            ...compPatch,
            imageUrl: compPatch.imageUrl || nextComponents[existingIdx].imageUrl,
          };
          updatedCount += 1;
        } else {
          nextComponents.push(compPatch);
          createdCount += 1;
        }

        if (row.component_features) {
          nextFeatures = nextFeatures.filter((f) => f.componentId !== compId);
          row.component_features
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((text) => {
              nextFeatures.push({ id: uid('feat'), componentId: compId, text });
            });
        }

        if (row.technical_specifications) {
          nextSpecs = nextSpecs.filter((s) => s.componentId !== compId);
          row.technical_specifications
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
            .forEach((pair) => {
              const [k, ...rest] = pair.split(':');
              nextSpecs.push({
                id: uid('spec'),
                componentId: compId,
                key: (k || '').trim(),
                value: rest.join(':').trim(),
              });
            });
        }
      });

      return {
        ...prev,
        ecosystems: nextEcosystems,
        components: nextComponents,
        features: nextFeatures,
        specifications: nextSpecs,
      };
    }, `CSV Import complete (${createdCount} created, ${updatedCount} updated)`);
    return { createdCount, updatedCount };
  };

  const handleAddMedia = (item) => {
    commitStore(
      (prev) => ({ ...prev, media: [item, ...prev.media] }),
      `Uploaded "${item.name}"`
    );
  };

  const handleUpdateMedia = (mediaId, patch) => {
    commitStore(
      (prev) => ({
        ...prev,
        media: prev.media.map((m) => (m.id === mediaId ? { ...m, ...patch } : m)),
      }),
      'Media updated'
    );
  };

  const handleDeleteMedia = (mediaId) => {
    setConfirmState({
      title: 'Delete Media Asset',
      message: 'Delete this media file from the library?',
      confirmLabel: 'Delete',
      onConfirm: () => {
        commitStore(
          (prev) => ({
            ...prev,
            media: prev.media.filter((m) => m.id !== mediaId),
          }),
          'Media deleted'
        );
        setConfirmState(null);
      },
    });
  };

  const handleSaveDraft = async () => {
    if (!activeEcosystem) return;
    if (isBackendEnabled()) {
      try {
        await api.draftEcosystem(activeEcosystem.id);
        await syncFromBackend();
        showToast('Saved as draft in Supabase', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to save draft.', 'error');
      }
      return;
    }
    handleUpdateEcosystem(activeEcosystem.id, { status: 'draft' });
    showToast('Saved as draft', 'success');
  };

  const handlePublishChanges = async () => {
    if (!activeEcosystem) return;
    if (isBackendEnabled()) {
      try {
        await api.publishEcosystem(activeEcosystem.id);
        await syncFromBackend();
        showToast('Published changes to Supabase', 'success');
      } catch (err) {
        showToast(err.message || 'Failed to publish ecosystem.', 'error');
      }
      return;
    }
    handleUpdateEcosystem(activeEcosystem.id, { status: 'published' });
    showToast('Published changes', 'success');
  };

  const primaryBrandColor = settings.appearance?.primaryColor || '#2563eb';

  return (
    <div
      className="admin-root studio-shell"
      style={{ '--primary': primaryBrandColor }}
    >
      {/* Fixed Dark Navy Left Sidebar */}
      <aside className="studio-sidebar">
        <div className="studio-brand">
          <div className="studio-brand-icon">
            {settings.general?.logoUrl ? (
              <img
                src={settings.general.logoUrl}
                alt=""
                style={{ width: 22, height: 22, borderRadius: 4, objectFit: 'cover' }}
              />
            ) : (
              <Layers size={18} strokeWidth={2} />
            )}
          </div>
          <div>
            <p className="studio-brand-name">
              {settings.general?.platformName || 'Ecosystem Studio'}
            </p>
            <span className="studio-brand-badge">Admin Panel</span>
          </div>
        </div>

        <nav className="studio-nav" aria-label="Admin Navigation">
          <button
            type="button"
            className={`studio-nav-item ${
              view === 'dashboard' ? 'active' : ''
            }`}
            onClick={() => setView('dashboard')}
          >
            <LayoutDashboard size={18} strokeWidth={1.75} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`studio-nav-item ${view === 'editor' ? 'active' : ''}`}
            onClick={() => {
              if (activeEcosystem) {
                setActiveEcosystemId(activeEcosystem.id);
                setView('editor');
              } else {
                setView('dashboard');
              }
            }}
          >
            <Layers size={18} strokeWidth={1.75} />
            <span>Ecosystems</span>
          </button>
          <button
            type="button"
            className={`studio-nav-item ${
              view === 'components' ? 'active' : ''
            }`}
            onClick={() => setView('components')}
          >
            <Blocks size={18} strokeWidth={1.75} />
            <span>Components</span>
          </button>
          <button
            type="button"
            className={`studio-nav-item ${
              view === 'csv-import' ? 'active' : ''
            }`}
            onClick={() => setView('csv-import')}
          >
            <FileSpreadsheet size={18} strokeWidth={1.75} />
            <span>CSV Import</span>
          </button>
          <button
            type="button"
            className={`studio-nav-item ${view === 'media' ? 'active' : ''}`}
            onClick={() => setView('media')}
          >
            <Images size={18} strokeWidth={1.75} />
            <span>Media Library</span>
          </button>
          <button
            type="button"
            className={`studio-nav-item ${view === 'settings' ? 'active' : ''}`}
            onClick={() => setView('settings')}
          >
            <Settings size={18} strokeWidth={1.75} />
            <span>Settings</span>
          </button>
        </nav>

        <div className="studio-sidebar-footer">
          <div className="studio-user-row">
            <div className="studio-avatar">RS</div>
            <div>
              <p className="studio-user-name">Rishabh Sipani</p>
              <p className="studio-user-role">Administrator</p>
            </div>
          </div>
          {onExitAdmin && (
            <button
              type="button"
              className="studio-exit-btn"
              onClick={onExitAdmin}
            >
              <LogOut size={14} strokeWidth={1.75} />
              <span>Exit to Public View</span>
            </button>
          )}
        </div>
      </aside>

      <main className="studio-main">
        {view === 'dashboard' && (
          <AdminDashboard
            store={store}
            onCreateEcosystem={handleCreateEcosystem}
            onEditEcosystem={(id) => {
              setActiveEcosystemId(id);
              setView('editor');
            }}
            onPreviewEcosystem={(id) => {
              setActiveEcosystemId(id);
              setView('preview');
            }}
            onDeleteEcosystem={handleDeleteEcosystem}
            onOpenCsvImport={() => setView('csv-import')}
            onOpenMedia={() => setView('media')}
          />
        )}

        {view === 'components' && (
          <ComponentsPage
            store={store}
            settings={settings}
            onAddComponent={handleAddStandaloneComponent}
            onUpdateComponent={handleUpdateComponent}
            onDeleteComponent={handleDeleteComponent}
            onBulkUpdateComponents={handleBulkUpdateComponents}
            onBulkDeleteComponents={handleBulkDeleteComponents}
            onOpenInEditor={(ecoId) => {
              if (ecoId) {
                setActiveEcosystemId(ecoId);
                setView('editor');
              }
            }}
            onPreviewEcosystem={(ecoId) => {
              if (ecoId) {
                setActiveEcosystemId(ecoId);
                setView('preview');
              }
            }}
            onImportCsv={handleImportCsv}
          />
        )}

        {view === 'csv-import' && (
          <CsvImportPage
            store={store}
            onApplyBulkImport={handleApplyBulkCsvImport}
          />
        )}

        {view === 'media' && (
          <MediaLibraryPage
            store={store}
            onAddMedia={handleAddMedia}
            onUpdateMedia={handleUpdateMedia}
            onDeleteMedia={handleDeleteMedia}
          />
        )}

        {view === 'settings' && (
          <SettingsPage
            settings={settings}
            store={store}
            onSaveSettings={(next) => {
              const res = saveSettings(next);
              if (res.ok) {
                setSettings(next);
                showToast('Settings saved', 'success');
              } else {
                showToast(res.error || 'Failed to save settings', 'error');
              }
            }}
            onRestoreBackup={(backup) => {
              commitStore(
                () => ({
                  ecosystems: backup.ecosystems || [],
                  components: backup.components || [],
                  features: backup.features || [],
                  specifications: backup.specifications || [],
                  media: backup.media || [],
                }),
                'Backup restored'
              );
              if (backup.settings) {
                saveSettings(backup.settings);
                setSettings(backup.settings);
              }
            }}
            onResetDemoData={() => {
              localStorage.removeItem('telecom_ecosystem_admin_v1');
              setStore(loadStore());
              showToast('Demo data restored', 'success');
            }}
            onOpenCsvImport={() => setView('csv-import')}
            onShowToast={showToast}
          />
        )}

        {view === 'editor' && activeEcosystem && (
          <HotspotMapper
            ecosystem={activeEcosystem}
            components={store.components.filter(
              (c) => c.ecosystemId === activeEcosystem.id
            )}
            features={store.features}
            specifications={store.specifications}
            onBackToDashboard={() => setView('dashboard')}
            onPreview={() => setView('preview')}
            onShareLink={() => handleShareLink(activeEcosystem.id)}
            onUpdateEcosystem={(patch) =>
              handleUpdateEcosystem(activeEcosystem.id, patch)
            }
            onAddHotspotAt={(x, y) =>
              handleAddHotspotAt(activeEcosystem.id, x, y)
            }
            onPlaceUnmapped={handlePlaceUnmapped}
            onUpdateComponent={handleUpdateComponent}
            onCommitHotspotPosition={handleCommitHotspotPosition}
            onUpdateFeatures={handleUpdateFeatures}
            onUpdateSpecs={handleUpdateSpecs}
            onDuplicateComponent={handleDuplicateComponent}
            onDeleteComponent={handleDeleteComponent}
            onImportCsv={(rows) => handleImportCsv(activeEcosystem.id, rows)}
            onSaveDraft={handleSaveDraft}
            onPublishChanges={handlePublishChanges}
            onConfirmHotspot={(comp) =>
              showToast(`Hotspot "${comp.title}" confirmed & saved`, 'success')
            }
          />
        )}
      </main>

      {toast && (
        <div className={`admin-toast admin-toast-${toast.type}`} role="status">
          {toast.type === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {confirmState && (
        <Dialog
          title={confirmState.title}
          size="sm"
          onClose={() => setConfirmState(null)}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setConfirmState(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmState.onConfirm}>
                {confirmState.confirmLabel || 'Confirm'}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0, fontSize: 13.5, color: '#475569' }}>
            {confirmState.message}
          </p>
        </Dialog>
      )}
    </div>
  );
}
