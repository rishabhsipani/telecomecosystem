import { forwardRef, memo } from "react";
import HotspotLayer from "./HotspotLayer";
import ecosystemImage from "../assets/telecom-ecosystem.jpg";

const World = memo(
  forwardRef(function World(
    {
      imageSrc,
      hotspots,
      selectedId,
      worldScale,
      onHotspotClick,
      onHotspotHover,
      onImageLoad,
      showHotspots = true,
    },
    ref
  ) {
    return (
      <div ref={ref} className="world-container">
        <img
          src={imageSrc || ecosystemImage}
          alt="Telecom Ecosystem"
          className="world-image"
          onLoad={onImageLoad}
          draggable={false}
        />
        {showHotspots && (
          <HotspotLayer
            hotspots={hotspots}
            selectedId={selectedId}
            worldScale={worldScale}
            onHotspotClick={onHotspotClick}
            onHotspotHover={onHotspotHover}
          />
        )}
      </div>
    );
  })
);

export default World;
