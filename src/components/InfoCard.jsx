import {
  memo,
  useEffect,
  useRef,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import gsap from "gsap";

function NetworkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="2.5" />
      <circle cx="5" cy="19" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M10.8 7.2 6.2 16.8M13.2 7.2l4.6 9.6M7.5 19h9" />
    </svg>
  );
}

const CATEGORY_LABELS = {
  SPACE: "Space Segment",
  AIR: "Airborne Network",
  LAND: "Terrestrial Core",
  SEA: "Maritime & Subsea",
};

const InfoCard = memo(
  forwardRef(function InfoCard(
    { hotspot, onClose, onExploreComponent, initialPos },
    ref
  ) {
    const cardRef = useRef(null);
    const openTlRef = useRef(null);

    useImperativeHandle(ref, () => cardRef.current);

    useEffect(() => {
      if (!cardRef.current) return;

      const card = cardRef.current;
      const prefersReducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

      if (openTlRef.current) {
        openTlRef.current.kill();
      }

      if (prefersReducedMotion) {
        gsap.set(card, { opacity: 1, scale: 1, maxHeight: "none" });
        return;
      }

      const iconArea = card.querySelector(".info-card-icon-area");
      const headerEls = card.querySelectorAll(".info-card-badge, .info-card-name");
      const descEl = card.querySelector(".info-card-description");
      const metaEls = card.querySelectorAll(
        ".info-card-divider, .info-card-section-row, .info-card-pills"
      );
      const ctaEl = card.querySelector(".info-card-cta");

      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
      });
      openTlRef.current = tl;

      tl.fromTo(
        card,
        { opacity: 0, scale: 0.86, maxHeight: 180 },
        {
          opacity: 1,
          scale: 1,
          maxHeight: 560,
          duration: 0.44,
          ease: "back.out(1.12)",
        },
        0
      );

      if (iconArea) {
        tl.fromTo(
          iconArea,
          { opacity: 0, scale: 0.94 },
          { opacity: 1, scale: 1, duration: 0.28 },
          0.02
        );
      }

      if (headerEls.length) {
        tl.fromTo(
          headerEls,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.26, stagger: 0.04 },
          0.1
        );
      }

      if (descEl) {
        tl.fromTo(
          descEl,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.26 },
          0.17
        );
      }

      if (metaEls.length) {
        tl.fromTo(
          metaEls,
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.24, stagger: 0.03 },
          0.23
        );
      }

      if (ctaEl) {
        tl.fromTo(
          ctaEl,
          { opacity: 0, y: 6 },
          { opacity: 1, y: 0, duration: 0.24 },
          0.29
        );
      }

      return () => {
        tl.kill();
      };
    }, [hotspot.id]);

    const handleClose = useCallback(
      (e) => {
        e.stopPropagation();
        if (openTlRef.current) {
          openTlRef.current.eventCallback("onReverseComplete", onClose);
          openTlRef.current.timeScale(1.6).reverse();
          return;
        }
        onClose();
      },
      [onClose]
    );

    const handleExplore = useCallback(
      (e) => {
        e.stopPropagation();
        onExploreComponent?.(hotspot);
      },
      [hotspot, onExploreComponent]
    );

    const initialStyle = initialPos
      ? {
          left: `${initialPos.left}px`,
          top: `${initialPos.top}px`,
        }
      : {};

    const categoryLabel = CATEGORY_LABELS[hotspot.category] || hotspot.category;

    return (
      <div className="info-card-overlay">
        <div
          ref={cardRef}
          className="info-card"
          style={initialStyle}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="info-card-close"
            onClick={handleClose}
            aria-label="Close"
            title="Close"
          >
            ✕
          </button>

          <div className="info-card-icon-area">
            <img
              src={hotspot.icon}
              alt={hotspot.name}
              className="info-card-icon-img"
            />
          </div>

          <div className="info-card-body">
            <span className="info-card-badge">{categoryLabel}</span>
            <h2 className="info-card-name">{hotspot.name}</h2>
            <p className="info-card-description">{hotspot.description}</p>

            <div className="info-card-divider" />

            <div className="info-card-section-row">
              <span className="info-card-icon-badge">
                <NetworkIcon />
              </span>
              <span className="info-card-section-title">Connected Systems</span>
            </div>

            <div className="info-card-pills">
              {hotspot.connections.slice(0, 3).map((conn, i) => (
                <span key={i} className="info-card-pill">
                  {conn}
                </span>
              ))}
            </div>

            <button
              type="button"
              className="info-card-cta"
              onClick={handleExplore}
            >
              <span>Explore Component</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  })
);

export default InfoCard;
