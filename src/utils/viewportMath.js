/**
 * Shared viewport geometry, zoom/pan clamping, and normalized image coordinate
 * utilities used by both the public EcosystemViewer and the admin HotspotMapper.
 */

export function computeContainSize(vpW, vpH, imgW, imgH) {
  if (!vpW || !vpH || !imgW || !imgH) {
    return { width: vpW || 0, height: vpH || 0 };
  }
  const vpAspect = vpW / vpH;
  const imgAspect = imgW / imgH;
  if (vpAspect > imgAspect) {
    return {
      width: vpH * imgAspect,
      height: vpH,
    };
  }
  return {
    width: vpW,
    height: vpW / imgAspect,
  };
}

export function clampViewportTransform(x, y, scale, vpW, vpH, displayW, displayH) {
  const wW = displayW * scale;
  const wH = displayH * scale;

  let cx;
  if (wW <= vpW) {
    cx = (vpW - wW) / 2;
  } else {
    cx = Math.min(0, Math.max(vpW - wW, x));
  }

  let cy;
  if (wH <= vpH) {
    cy = (vpH - wH) / 2;
  } else {
    cy = Math.min(0, Math.max(vpH - wH, y));
  }

  return { x: cx, y: cy };
}

export function zoomAtPoint(
  current,
  nextScale,
  focalX,
  focalY,
  vpW,
  vpH,
  displayW,
  displayH
) {
  const oldScale = current.scale || 1;
  const worldX = (focalX - current.x) / oldScale;
  const worldY = (focalY - current.y) / oldScale;

  const rawX = focalX - worldX * nextScale;
  const rawY = focalY - worldY * nextScale;
  const clamped = clampViewportTransform(
    rawX,
    rawY,
    nextScale,
    vpW,
    vpH,
    displayW,
    displayH
  );

  return {
    x: clamped.x,
    y: clamped.y,
    scale: nextScale,
  };
}

export function clientToNormalizedImageCoords(clientX, clientY, stageRect) {
  if (!stageRect || stageRect.width === 0 || stageRect.height === 0) {
    return null;
  }
  const x = ((clientX - stageRect.left) / stageRect.width) * 100;
  const y = ((clientY - stageRect.top) / stageRect.height) * 100;
  return {
    x: Math.round(Math.max(0, Math.min(100, x)) * 100) / 100,
    y: Math.round(Math.max(0, Math.min(100, y)) * 100) / 100,
  };
}
