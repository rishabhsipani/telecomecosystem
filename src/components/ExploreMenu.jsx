import { memo, useEffect, useRef } from "react";

const MENU_GROUPS_LEFT = [
  {
    id: "space-satellite",
    title: "SPACE & SATELLITE",
    items: [
      { id: "insat-gsat", name: "INSAT / GSAT Satellite" },
      { id: "navic-gps", name: "NAVIC / GPS Satellite" },
      { id: "earth-station", name: "Satellite Dish / Earth Station" },
    ],
  },
  {
    id: "maritime",
    title: "MARITIME",
    items: [
      { id: "submarine-cables", name: "Submarine Cables" },
      { id: "submarine", name: "Submarine" },
      { id: "naval-coast-guard", name: "Naval & Coast Guard" },
    ],
  },
];

const MENU_GROUPS_RIGHT = [
  {
    id: "mobile-infrastructure",
    title: "MOBILE & CORE INFRASTRUCTURE",
    items: [
      { id: "core-network", name: "National Core Network / Data Center" },
      { id: "mobile-network", name: "Mobile Network Tower" },
      { id: "telecom-exchange", name: "Telecom Exchange / Switching Centre" },
      { id: "rural-exchange", name: "Rural Exchange" },
      { id: "microwave-tower", name: "Microwave Communication Tower" },
      { id: "fiber-backbone", name: "Fiber Optic Backbone" },
    ],
  },
  {
    id: "aviation",
    title: "AVIATION",
    items: [
      { id: "aircraft", name: "Aircraft" },
      { id: "air-traffic-control", name: "Air Traffic Control" },
      { id: "radar-station", name: "Radar Station" },
      { id: "vhf-hf-adsb", name: "VHF / HF / ADS-B" },
    ],
  },
];

const ExploreMenu = memo(function ExploreMenu({
  isOpen,
  onClose,
  onSelect,
  activeId,
  hotspots,
  onAdminLogin,
}) {
  const panelRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  let leftGroups = MENU_GROUPS_LEFT;
  let rightGroups = MENU_GROUPS_RIGHT;

  if (Array.isArray(hotspots)) {
    const byCat = new Map();
    hotspots.forEach((h) => {
      const cat = (h.category || "General").toUpperCase();
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat).push({ id: h.id, name: h.title });
    });
    const allGroups = Array.from(byCat.entries()).map(([title, items]) => ({
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title,
      items,
    }));
    const mid = Math.ceil(allGroups.length / 2);
    leftGroups = allGroups.slice(0, mid);
    rightGroups = allGroups.slice(mid);
  }

  return (
    <div
      className="explore-menu-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="presentation"
    >
      <div
        ref={panelRef}
        className="explore-menu-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="explore-menu-title"
        aria-describedby="explore-menu-subtitle"
      >
        {/* Header */}
        <div className="explore-menu-header">
          <div className="explore-menu-title-block">
            <h2 id="explore-menu-title" className="explore-menu-title">
              Explore Ecosystem
            </h2>
            <p id="explore-menu-subtitle" className="explore-menu-subtitle">
              Select a component to explore
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {onAdminLogin && (
              <button
                type="button"
                onClick={onAdminLogin}
                style={{
                  padding: "7px 14px",
                  borderRadius: 999,
                  border: "1px solid rgba(86, 56, 245, 0.28)",
                  background: "rgba(86, 56, 245, 0.08)",
                  color: "#4338ca",
                  fontFamily: "inherit",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Admin Login
              </button>
            )}
            <button
              className="explore-close-btn"
              onClick={onClose}
              aria-label="Close Explore Ecosystem menu"
              type="button"
            >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          </div>
        </div>

        {/* Content: 2-column layout */}
        <div className="explore-menu-content">
          {/* Left Column: Space & Satellite, Maritime */}
          <div className="explore-menu-column explore-menu-column--left">
            {leftGroups.map((group) => (
              <section key={group.id} className="explore-group-section">
                <h3 className="explore-group-heading">{group.title}</h3>
                <ul className="explore-group-list">
                  {group.items.map((item) => {
                    const isSelected = activeId === item.id;
                    return (
                      <li key={item.id} className="explore-group-item">
                        <button
                          type="button"
                          className={`explore-row-btn ${isSelected ? "selected" : ""}`}
                          onClick={() => onSelect(item.id)}
                        >
                          <span className="explore-row-name">{item.name}</span>
                          <svg
                            className="explore-row-chevron"
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          {/* Right Column: Mobile & Core Infrastructure, Aviation */}
          <div className="explore-menu-column explore-menu-column--right">
            {rightGroups.map((group) => (
              <section key={group.id} className="explore-group-section">
                <h3 className="explore-group-heading">{group.title}</h3>
                <ul className="explore-group-list">
                  {group.items.map((item) => {
                    const isSelected = activeId === item.id;
                    return (
                      <li key={item.id} className="explore-group-item">
                        <button
                          type="button"
                          className={`explore-row-btn ${isSelected ? "selected" : ""}`}
                          onClick={() => onSelect(item.id)}
                        >
                          <span className="explore-row-name">{item.name}</span>
                          <svg
                            className="explore-row-chevron"
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

export default ExploreMenu;
