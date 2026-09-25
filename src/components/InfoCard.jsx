import { memo, useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from "react";
import gsap from "gsap";

const InfoCard = memo(
  forwardRef(function InfoCard({ hotspot, onClose, initialPos }, ref) {
    const cardRef = useRef(null);

    useImperativeHandle(ref, () => cardRef.current);

    useEffect(() => {
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, scale: 0.95 },
          { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" }
        );
      }
    }, [hotspot.id]);

    const handleClose = useCallback(
      (e) => {
        e.stopPropagation();
        if (cardRef.current) {
          gsap.to(cardRef.current, {
            opacity: 0,
            scale: 0.96,
            duration: 0.2,
            ease: "power2.in",
            onComplete: onClose,
          });
        } else {
          onClose();
        }
      },
      [onClose]
    );

    const initialStyle = initialPos
      ? {
          left: `${initialPos.left}px`,
          top: `${initialPos.top}px`,
        }
      : {};

    return (
      <div className="info-card-overlay">
        <div
          ref={cardRef}
          className="info-card"
          style={initialStyle}
          onClick={(e) => e.stopPropagation()}
        >
          <button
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
            <h2 className="info-card-name">{hotspot.name}</h2>
            <p className="info-card-description">{hotspot.description}</p>

            <div className="info-card-divider" />

            <div className="info-card-section-title">Connected Systems</div>
            <ul className="info-card-connections">
              {hotspot.connections.map((conn, i) => (
                <li key={i} className="info-card-connection">
                  {conn}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  })
);

export default InfoCard;
