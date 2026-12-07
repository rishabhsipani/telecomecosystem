import { forwardRef } from "react";

const CATEGORY_LABELS = {
  SPACE: "Space Segment",
  AIR: "Airborne Network",
  LAND: "Terrestrial Core",
  SEA: "Maritime & Subsea",
};

function NetworkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="5" cy="19" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M10.8 7.2 6.2 16.8M13.2 7.2l4.6 9.6M7.5 19h9" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 12 12 17 22 12" />
      <polyline points="2 17 12 22 22 17" />
    </svg>
  );
}

function CpuIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

const ComponentDetailView = forwardRef(function ComponentDetailView(
  { hotspot, onBack },
  ref
) {
  if (!hotspot) return null;

  const categoryLabel = CATEGORY_LABELS[hotspot.category] || hotspot.category;
  const details = hotspot.details;

  return (
    <div
      ref={ref}
      className="detail-fullscreen"
      role="dialog"
      aria-label={`${hotspot.name} full view`}
    >
      <div className="detail-fullscreen-inner">
        <header className="detail-fullscreen-header">
          <button
            type="button"
            className="info-detail-back"
            onClick={onBack}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Back to Ecosystem</span>
          </button>

          <button
            type="button"
            className="info-card-close info-detail-close"
            onClick={onBack}
            aria-label="Close detail view"
            title="Close"
          >
            ✕
          </button>
        </header>

        <section className="detail-fullscreen-hero">
          <div className="detail-fullscreen-media">
            <img
              src={hotspot.icon}
              alt={hotspot.name}
              className="detail-fullscreen-img"
            />
          </div>

          <div className="detail-fullscreen-intro">
            <span className="info-card-badge">{categoryLabel}</span>
            <h1 className="detail-fullscreen-title">{hotspot.name}</h1>
            <p className="detail-fullscreen-lead">{hotspot.description}</p>
          </div>
        </section>

        {details && (
          <section className="detail-fullscreen-grid">
            <div className="info-detail-block">
              <div className="info-card-section-row">
                <span className="info-card-icon-badge">
                  <CompassIcon />
                </span>
                <h2 className="info-card-section-title">Purpose &amp; Functionality</h2>
              </div>
              <p className="info-detail-text">{details.purpose}</p>
              <p className="info-detail-text">{details.functionality}</p>
            </div>

            <div className="info-detail-block">
              <div className="info-card-section-row">
                <span className="info-card-icon-badge">
                  <CpuIcon />
                </span>
                <h2 className="info-card-section-title">Technical Specifications</h2>
              </div>
              <div className="info-detail-specs">
                {details.specs.map((spec, idx) => (
                  <div key={idx} className="info-detail-spec-item">
                    <span className="info-detail-spec-label">{spec.label}</span>
                    <span className="info-detail-spec-value">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="info-detail-block">
              <div className="info-card-section-row">
                <span className="info-card-icon-badge">
                  <LayersIcon />
                </span>
                <h2 className="info-card-section-title">Key Applications</h2>
              </div>
              <ul className="info-detail-list">
                {details.applications.map((app, idx) => (
                  <li key={idx} className="info-detail-list-item">
                    {app}
                  </li>
                ))}
              </ul>
            </div>

            <div className="info-detail-block">
              <div className="info-card-section-row">
                <span className="info-card-icon-badge">
                  <NetworkIcon />
                </span>
                <h2 className="info-card-section-title">Connected Systems</h2>
              </div>
              <div className="info-card-pills">
                {hotspot.connections.map((conn, idx) => (
                  <span key={idx} className="info-card-pill">
                    {conn}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
});

export default ComponentDetailView;
