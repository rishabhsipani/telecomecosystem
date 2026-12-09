import { memo } from "react";
import Hotspot from "./Hotspot";
import { hotspots as defaultHotspots } from "../data/hotspots";

const HotspotLayer = memo(function HotspotLayer({
  hotspots,
  selectedId,
  worldScale,
  onHotspotClick,
  onHotspotHover,
}) {
  const list = hotspots || defaultHotspots;
  return (
    <div className="hotspot-layer">
      {list.map((hotspot) => (
        <Hotspot
          key={hotspot.id}
          hotspot={hotspot}
          isSelected={selectedId === hotspot.id}
          isDimmed={selectedId !== null && selectedId !== hotspot.id}
          worldScale={worldScale}
          onHotspotClick={onHotspotClick}
          onHotspotHover={onHotspotHover}
        />
      ))}
    </div>
  );
});

export default HotspotLayer;
