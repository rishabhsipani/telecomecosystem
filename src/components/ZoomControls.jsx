import { memo } from "react";

const ZoomControls = memo(function ZoomControls({
  onZoomIn,
  onZoomOut,
  onPanLeft,
  onPanRight,
  onPrevHotspot,
  onNextHotspot,
  hasActiveCard,
}) {
  const handleLeftClick = () => {
    if (hasActiveCard) {
      onPrevHotspot();
    } else {
      onPanLeft();
    }
  };

  const handleRightClick = () => {
    if (hasActiveCard) {
      onNextHotspot();
    } else {
      onPanRight();
    }
  };

  return (
    <div className="zoom-controls">
      <button
        className="ctrl-btn btn-up"
        onClick={onZoomIn}
        title="Zoom In"
        aria-label="Zoom In"
      >
        +
      </button>
      <button
        className={`ctrl-btn btn-left${hasActiveCard ? ' ctrl-btn--nav-mode' : ''}`}
        onClick={handleLeftClick}
        title={hasActiveCard ? "Previous Hotspot" : "Pan Left"}
        aria-label={hasActiveCard ? "Previous Hotspot" : "Pan Left"}
      >
        <svg viewBox="0 0 24 24" width="13" height="13">
          <polygon points="17,5 7,12 17,19" fill="currentColor" />
        </svg>
      </button>
      <button
        className={`ctrl-btn btn-right${hasActiveCard ? ' ctrl-btn--nav-mode' : ''}`}
        onClick={handleRightClick}
        title={hasActiveCard ? "Next Hotspot" : "Pan Right"}
        aria-label={hasActiveCard ? "Next Hotspot" : "Pan Right"}
      >
        <svg viewBox="0 0 24 24" width="13" height="13">
          <polygon points="7,5 17,12 7,19" fill="currentColor" />
        </svg>
      </button>
      <button
        className="ctrl-btn btn-down"
        onClick={onZoomOut}
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        −
      </button>
    </div>
  );
});

export default ZoomControls;
