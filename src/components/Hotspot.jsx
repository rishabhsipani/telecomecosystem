import { memo, useCallback } from "react";

const Hotspot = memo(function Hotspot({
  hotspot,
  isSelected,
  isDimmed,
  worldScale,
  onHotspotClick,
  onHotspotHover,
}) {
  // Inverse-scale to keep marker visually consistent during zoom
  const inverseScale = 1 / Math.max(worldScale, 0.5);

  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      onHotspotClick(hotspot.id);
    },
    [hotspot.id, onHotspotClick]
  );

  const handleMouseEnter = useCallback(() => {
    onHotspotHover(hotspot.id);
  }, [hotspot.id, onHotspotHover]);

  const handleMouseLeave = useCallback(() => {
    onHotspotHover(null);
  }, [onHotspotHover]);

  const isRoute = hotspot.type === "route";

  let className = "hotspot";
  if (isSelected) className += " selected";
  if (isDimmed) className += " dimmed";
  if (isRoute) className += " route-hotspot";

  return (
    <div
      className={className}
      style={{
        left: `${hotspot.x}%`,
        top: `${hotspot.y}%`,
      }}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="hotspot-marker"
        style={{ transform: `translate(-50%, -50%) scale(${inverseScale})` }}
      >
        <div className="hotspot-dot" />
        <div className="hotspot-ring" />
        <div className="hotspot-glow" />
        {isRoute && (
          <div
            className="hotspot-interaction-area"
            style={{
              width: `${(hotspot.routeWidth || 15) * 10}px`,
              height: `${(hotspot.routeHeight || 6) * 10}px`,
            }}
          />
        )}
        <div className="hotspot-label">{hotspot.name}</div>
      </div>
    </div>
  );
});

export default Hotspot;
