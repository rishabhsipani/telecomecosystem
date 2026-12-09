import { hotspots as seedHotspots } from "../data/hotspots";
import defaultEcosystemImage from "../assets/telecom-ecosystem.jpg";

const STORAGE_KEY = "telecom_ecosystem_admin_v1";

export function uid(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createInitialStore() {
  const now = new Date().toISOString();
  const ecoId = "eco_telecom_default";

  const ecosystems = [
    {
      id: ecoId,
      name: "Telecom Ecosystem",
      description:
        "Interactive national telecommunications infrastructure spanning Space, Air, Land, and Sea.",
      imageUrl: defaultEcosystemImage,
      imageWidth: 1672,
      imageHeight: 941,
      status: "published",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const components = [];
  const features = [];
  const specifications = [];

  seedHotspots.forEach((h, idx) => {
    const compId = `comp_${h.id}`;
    components.push({
      id: compId,
      ecosystemId: ecoId,
      title: h.name,
      category: h.category,
      shortDescription: h.description,
      detailedDescription: h.details?.purpose
        ? `${h.details.purpose} ${h.details.functionality || ""}`.trim()
        : h.description,
      imageUrl: h.icon,
      x: h.x,
      y: h.y,
      mapped: true,
      order: idx + 1,
      visible: true,
      applications: h.details?.applications ? [...h.details.applications] : [],
      connectedSystems: h.connections ? [...h.connections] : [],
      externalLinks: [],
    });

    if (h.details?.applications) {
      h.details.applications.forEach((app, fIdx) => {
        features.push({
          id: uid("feat"),
          componentId: compId,
          text: app,
          order: fIdx + 1,
        });
      });
    }

    if (h.details?.specs) {
      h.details.specs.forEach((sp, sIdx) => {
        specifications.push({
          id: uid("spec"),
          componentId: compId,
          key: sp.label,
          value: sp.value,
          order: sIdx + 1,
        });
      });
    }
  });

  return {
    ecosystems,
    components,
    features,
    specifications,
    media: [],
  };
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      saveStore(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.ecosystems)) {
      return createInitialStore();
    }
    return parsed;
  } catch {
    return createInitialStore();
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err?.name === "QuotaExceededError"
          ? "Browser storage limit reached. Try using smaller or compressed images."
          : "Failed to save changes.",
    };
  }
}

/**
 * Converts normalized admin entities into the exact shape consumed by EcosystemViewer.
 */
export function buildViewerData(store, ecosystemId) {
  const eco = store.ecosystems.find((e) => e.id === ecosystemId);
  if (!eco) return null;

  const ecoComponents = store.components
    .filter((c) => c.ecosystemId === ecosystemId && c.visible && c.mapped)
    .sort((a, b) => a.order - b.order);

  const hotspots = ecoComponents.map((c) => {
    const compFeatures = store.features
      .filter((f) => f.componentId === c.id)
      .sort((a, b) => a.order - b.order)
      .map((f) => f.text)
      .filter(Boolean);

    const compSpecs = store.specifications
      .filter((s) => s.componentId === c.id)
      .sort((a, b) => a.order - b.order)
      .filter((s) => s.key || s.value)
      .map((s) => ({ label: s.key, value: s.value }));

    return {
      id: c.id,
      name: c.title,
      category: c.category || "GENERAL",
      x: c.x,
      y: c.y,
      icon: c.imageUrl || eco.imageUrl,
      description: c.shortDescription || "",
      connections: c.connectedSystems || [],
      details: {
        purpose: c.detailedDescription || c.shortDescription || "",
        functionality: "",
        applications: compFeatures.length ? compFeatures : c.applications || [],
        specs: compSpecs,
        externalLinks: c.externalLinks || [],
      },
    };
  });

  return {
    image: eco.imageUrl,
    imageWidth: eco.imageWidth || 1672,
    imageHeight: eco.imageHeight || 941,
    hotspots,
  };
}
