import { forwardRef, useEffect, useRef } from "react";
import gsap from "gsap";
import ecosystemImage from "../assets/telecom-ecosystem.jpg";

const CATEGORY_LABELS = {
  SPACE: "Space Segment",
  AIR: "Airborne Network",
  LAND: "Terrestrial Core",
  SEA: "Maritime & Subsea",
};

function NetworkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="5" cy="19" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M10.8 7.2 6.2 16.8M13.2 7.2l4.6 9.6M7.5 19h9" />
    </svg>
  );
}

function LayersIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 12 12 17 22 12" />
      <polyline points="2 17 12 22 22 17" />
    </svg>
  );
}

function CpuIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

const ComponentDetailView = forwardRef(function ComponentDetailView(
  { hotspot, onBack },
  ref
) {
  const bgRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!hotspot) return;
    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    if (prefersReducedMotion) return;

    if (bgRef.current) {
      gsap.fromTo(
        bgRef.current,
        { opacity: 0.4, scale: 1.03 },
        { opacity: 1, scale: 1.08, duration: 0.75, ease: "power2.out" }
      );
    }

    if (contentRef.current) {
      const items = contentRef.current.querySelectorAll(".detail-stagger");
      gsap.fromTo(
        items,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          stagger: 0.06,
          delay: 0.12,
          ease: "power2.out",
        }
      );
    }
  }, [hotspot]);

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
      {/* Full-screen blurred ecosystem backdrop with dark navy/charcoal tint */}
      <div
        ref={bgRef}
        className="detail-fullscreen-bg"
        style={{ backgroundImage: `url(${ecosystemImage})` }}
        aria-hidden="true"
      />
      <div className="detail-fullscreen-veil" aria-hidden="true" />

      {/* Minimal top bar directly on background */}
      <header className="detail-fullscreen-header">
        <button
          type="button"
          className="detail-minimal-back"
          onClick={onBack}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          <span>Back to Ecosystem</span>
        </button>

        <button
          type="button"
          className="detail-minimal-close"
          onClick={onBack}
          aria-label="Close detail view"
          title="Close"
        >
          <span>Close</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </header>

      {/* Editorial content directly over the atmospheric backdrop */}
      <main ref={contentRef} className="detail-fullscreen-inner">
        <section className="detail-editorial-hero detail-stagger">
          <div className="detail-editorial-media">
            <img
              src={hotspot.icon}
              alt={hotspot.name}
              className="detail-fullscreen-img"
            />
          </div>

          <div className="detail-editorial-head">
            <span className="detail-editorial-kicker">
              {`/// ${categoryLabel}`}
            </span>
            <h1 className="detail-fullscreen-title">{hotspot.name}</h1>
            <p className="detail-fullscreen-lead">{hotspot.description}</p>
          </div>
        </section>

        {details && (
          <div className="detail-editorial-sections">
            <section className="detail-editorial-section detail-stagger">
              <div className="detail-section-label">
                <span className="detail-section-icon">
                  <CompassIcon />
                </span>
                <h2 className="detail-section-heading">Purpose &amp; Functionality</h2>
              </div>
              <div className="detail-section-body">
                <p className="detail-editorial-text">{details.purpose}</p>
                <p className="detail-editorial-text">{details.functionality}</p>
              </div>
            </section>

            <section className="detail-editorial-section detail-stagger">
              <div className="detail-section-label">
                <span className="detail-section-icon">
                  <CpuIcon />
                </span>
                <h2 className="detail-section-heading">Technical Specifications</h2>
              </div>
              <div className="detail-specs-grid">
                {details.specs.map((spec, idx) => (
                  <div key={idx} className="detail-spec-row">
                    <span className="detail-spec-label">{spec.label}</span>
                    <span className="detail-spec-value">{spec.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="detail-editorial-section detail-stagger">
              <div className="detail-section-label">
                <span className="detail-section-icon">
                  <LayersIcon />
                </span>
                <h2 className="detail-section-heading">Key Applications</h2>
              </div>
              <ul className="detail-apps-list">
                {details.applications.map((app, idx) => (
                  <li key={idx} className="detail-apps-item">
                    {app}
                  </li>
                ))}
              </ul>
            </section>

            <section className="detail-editorial-section detail-stagger">
              <div className="detail-section-label">
                <span className="detail-section-icon">
                  <NetworkIcon />
                </span>
                <h2 className="detail-section-heading">Connected Systems</h2>
              </div>
              <div className="detail-systems-row">
                {hotspot.connections.map((conn, idx) => (
                  <span key={idx} className="detail-system-tag">
                    {conn}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
});

export default ComponentDetailView;
