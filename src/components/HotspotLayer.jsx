import { memo } from "react";
import Hotspot from "./Hotspot";
import { hotspots } from "../data/hotspots";

const HotspotLayer = memo(function HotspotLayer({
  selectedId,
  worldScale,
  onHotspotClick,
  onHotspotHover,
}) {
  return (
    <div className="hotspot-layer">
      {hotspots.map((hotspot) => (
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
