import { useRef, useCallback, useEffect, useState } from "react";
import gsap from "gsap";
import World from "./World";
import HotspotLayer from "./HotspotLayer";
import InfoCard from "./InfoCard";
import NavigationControls from "./NavigationControls";
import ZoomControls from "./ZoomControls";
import ExploreDock from "./ExploreDock";
import ExploreMenu from "./ExploreMenu";
import VolumetricCloudOverlay from "./VolumetricCloudOverlay";
import ComponentDetailView from "./ComponentDetailView";
import { hotspots as defaultHotspots } from "../data/hotspots";

// Constants
const MIN_ZOOM = 1.0;
const MAX_ZOOM = 1.5; // Strictly capped at 150% zoom
const ZOOM_SPEED = 0.08;
const IMG_W = 1672;
const IMG_H = 941;

export default function EcosystemViewer({ introComplete = true, ecosystemData = null, onAdminLogin = null }) {
  const activeHotspots = ecosystemData?.hotspots || defaultHotspots;
  const activeImgW = ecosystemData?.imageWidth || IMG_W;
  const activeImgH = ecosystemData?.imageHeight || IMG_H;
  const activeImageSrc = ecosystemData?.image || undefined;
  const viewportRef = useRef(null);
  const worldRef = useRef(null);
  const hotspotStageRef = useRef(null);

  // High-frequency refs (no React re-render on pointer move)
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const dragRef = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
  });
  const worldSizeRef = useRef({ width: 0, height: 0 });
  const pinchRef = useRef({ initialDistance: 0, initialScale: 1 });

  // React state for rendering
  const [selectedId, setSelectedId] = useState(null);
  const [detailHotspot, setDetailHotspot] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [worldScale, setWorldScale] = useState(1);
  const [isLoaded, setIsLoaded] = useState(false);
  const [cardPos, setCardPos] = useState({ left: 40, top: 40 });

  const cardElementRef = useRef(null);
  const detailViewRef = useRef(null);
  const zoomTunnelRef = useRef(null);
  const blurFilterRef = useRef(null);
  const redShiftRef = useRef(null);
  const blueShiftRef = useRef(null);
  const isZoomTransitioningRef = useRef(false);
  const zoomFocalRef = useRef({ hsX: 0, hsY: 0 });
  const selectedHotspot = selectedId
    ? activeHotspots.find((h) => h.id === selectedId)
    : null;
  const selectedHotspotRef = useRef(selectedHotspot);
  useEffect(() => {
    selectedHotspotRef.current = selectedHotspot;
  }, [selectedHotspot]);

  // ── Clamp transform to boundaries (hard edge — no dark gap) ──
  const clampTransform = useCallback((x, y, scale) => {
    const vp = viewportRef.current;
    if (!vp) return { x, y };

    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const wW = worldSizeRef.current.width * scale;
    const wH = worldSizeRef.current.height * scale;

    let cx = x;
    let cy = y;

    if (wW <= vpW) {
      // Image narrower than viewport → center it
      cx = (vpW - wW) / 2;
    } else {
      // Image wider → left edge can't go right of 0, right edge can't go left of vpW
      cx = Math.min(0, Math.max(vpW - wW, x));
    }

    if (wH <= vpH) {
      cy = (vpH - wH) / 2;
    } else {
      cy = Math.min(0, Math.max(vpH - wH, y));
    }

    return { x: cx, y: cy };
  }, []);

  // ── Calculate screen position of card next to a hotspot ──
  const calculateCardPosition = useCallback((hotspot, transform) => {
    const vp = viewportRef.current;
    if (!hotspot || !vp) return { left: 40, top: 40 };

    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const wSize = worldSizeRef.current;
    const t = transform || transformRef.current;

    // Hotspot on-screen position in viewport coordinates
    const scale = t.scale ?? transformRef.current.scale ?? 1;
    const hsScreenX = t.x + (hotspot.x / 100) * wSize.width * scale;
    const hsScreenY = t.y + (hotspot.y / 100) * wSize.height * scale;

    const cardW = 332;
    const cardH = 490;
    const gap = 24;

    // Horizontal placement: right or left of hotspot
    let left;
    if (hsScreenX + gap + cardW <= vpW - 20) {
      // Room on the right
      left = hsScreenX + gap;
    } else if (hsScreenX - gap - cardW >= 20) {
      // Room on the left
      left = hsScreenX - gap - cardW;
    } else if (hsScreenX > vpW / 2) {
      // Place on left, clamped
      left = Math.max(16, hsScreenX - gap - cardW);
    } else {
      // Place on right, clamped
      left = Math.min(vpW - cardW - 16, hsScreenX + gap);
    }

    // Vertical placement: align slightly above center of hotspot, clamped
    let top = hsScreenY - 70;
    top = Math.max(20, Math.min(vpH - cardH - 20, top));

    return { left: Math.round(left), top: Math.round(top) };
  }, []);

  const updateCardPos = useCallback(() => {
    if (!cardElementRef.current || !selectedHotspotRef.current || !viewportRef.current) return;
    if (typeof window !== "undefined" && window.innerWidth <= 640) return;

    const pos = calculateCardPosition(selectedHotspotRef.current, transformRef.current);
    cardElementRef.current.style.left = `${pos.left}px`;
    cardElementRef.current.style.top = `${pos.top}px`;
  }, [calculateCardPosition]);

  // ── Apply transform via GSAP ──
  const applyTransform = useCallback(
    (animated = false, duration = 0.4) => {
      const el = worldRef.current;
      if (!el) return;

      const t = transformRef.current;
      const clamped = clampTransform(t.x, t.y, t.scale);
      t.x = clamped.x;
      t.y = clamped.y;

      const targets = hotspotStageRef.current ? [el, hotspotStageRef.current] : el;

      if (animated) {
        gsap.to(targets, {
          x: t.x,
          y: t.y,
          scale: t.scale,
          duration,
          ease: "power2.out",
          onUpdate: () => {
            const s = gsap.getProperty(el, "scaleX");
            setWorldScale(s);
            updateCardPos();
          },
          onComplete: () => {
            updateCardPos();
          },
        });
      } else {
        gsap.set(targets, { x: t.x, y: t.y, scale: t.scale });
        setWorldScale(t.scale);
        updateCardPos();
      }
    },
    [clampTransform, updateCardPos]
  );

  // ── Center world on load / resize ──
  const centerWorld = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const imgAspect = activeImgW / activeImgH;
    const vpAspect = vpW / vpH;

    let displayW, displayH;
    if (vpAspect > imgAspect) {
      displayW = vpW;
      displayH = vpW / imgAspect;
    } else {
      displayH = vpH;
      displayW = vpH * imgAspect;
    }

    worldSizeRef.current = { width: displayW, height: displayH };

    const el = worldRef.current;
    if (el) {
      el.style.width = `${displayW}px`;
      el.style.height = `${displayH}px`;
    }
    if (hotspotStageRef.current) {
      hotspotStageRef.current.style.width = `${displayW}px`;
      hotspotStageRef.current.style.height = `${displayH}px`;
    }

    transformRef.current = {
      x: (vpW - displayW) / 2,
      y: (vpH - displayH) / 2,
      scale: 1,
    };
    applyTransform(false);
  }, [applyTransform]);

  // ── Image loaded ──
  const handleImageLoad = useCallback(() => {
    centerWorld();
    setIsLoaded(true);
  }, [centerWorld]);

  // ── Mouse Wheel Zoom (toward cursor) ──
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const t = transformRef.current;
      const oldScale = t.scale;
      const delta = e.deltaY > 0 ? -ZOOM_SPEED : ZOOM_SPEED;
      const newScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, oldScale + delta));
      if (newScale === oldScale) return;

      const rect = vp.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const worldX = (mouseX - t.x) / oldScale;
      const worldY = (mouseY - t.y) / oldScale;

      t.scale = newScale;
      t.x = mouseX - worldX * newScale;
      t.y = mouseY - worldY * newScale;

      applyTransform(false);
    };

    vp.addEventListener("wheel", handleWheel, { passive: false });
    return () => vp.removeEventListener("wheel", handleWheel);
  }, [applyTransform]);

  // ── Mouse Drag ──
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const onDown = (e) => {
      if (e.button !== 0) return;
      dragRef.current = {
        isDragging: true,
        startX: e.clientX,
        startY: e.clientY,
        startTx: transformRef.current.x,
        startTy: transformRef.current.y,
      };
      vp.classList.add("dragging");
    };

    const onMove = (e) => {
      const d = dragRef.current;
      if (!d.isDragging) return;
      transformRef.current.x = d.startTx + (e.clientX - d.startX);
      transformRef.current.y = d.startTy + (e.clientY - d.startY);
      applyTransform(false);
    };

    const onUp = () => {
      if (dragRef.current.isDragging) {
        dragRef.current.isDragging = false;
        vp.classList.remove("dragging");
        applyTransform(true, 0.25);
      }
    };

    vp.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);

    return () => {
      vp.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [applyTransform]);

  // ── Touch: Pan + Pinch ──
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const onTouchStart = (e) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        dragRef.current = {
          isDragging: true,
          startX: touch.clientX,
          startY: touch.clientY,
          startTx: transformRef.current.x,
          startTy: transformRef.current.y,
        };
      } else if (e.touches.length === 2) {
        dragRef.current.isDragging = false;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        pinchRef.current = {
          initialDistance: Math.hypot(
            t2.clientX - t1.clientX,
            t2.clientY - t1.clientY
          ),
          initialScale: transformRef.current.scale,
        };
      }
    };

    const onTouchMove = (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && dragRef.current.isDragging) {
        const touch = e.touches[0];
        transformRef.current.x =
          dragRef.current.startTx + (touch.clientX - dragRef.current.startX);
        transformRef.current.y =
          dragRef.current.startTy + (touch.clientY - dragRef.current.startY);
        applyTransform(false);
      } else if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(
          t2.clientX - t1.clientX,
          t2.clientY - t1.clientY
        );
        const p = pinchRef.current;
        const newScale = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, p.initialScale * (dist / p.initialDistance))
        );

        const rect = vp.getBoundingClientRect();
        const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const midY = (t1.clientY + t2.clientY) / 2 - rect.top;

        const oldScale = transformRef.current.scale;
        const worldX = (midX - transformRef.current.x) / oldScale;
        const worldY = (midY - transformRef.current.y) / oldScale;

        transformRef.current.scale = newScale;
        transformRef.current.x = midX - worldX * newScale;
        transformRef.current.y = midY - worldY * newScale;
        applyTransform(false);
      }
    };

    const onTouchEnd = (e) => {
      if (e.touches.length === 0) {
        dragRef.current.isDragging = false;
        applyTransform(true, 0.25);
      }
    };

    vp.addEventListener("touchstart", onTouchStart, { passive: false });
    vp.addEventListener("touchmove", onTouchMove, { passive: false });
    vp.addEventListener("touchend", onTouchEnd);

    return () => {
      vp.removeEventListener("touchstart", onTouchStart);
      vp.removeEventListener("touchmove", onTouchMove);
      vp.removeEventListener("touchend", onTouchEnd);
    };
  }, [applyTransform]);

  // ── Resize ──
  useEffect(() => {
    const onResize = () => {
      if (isLoaded) centerWorld();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [isLoaded, centerWorld]);

  // ── Focus & zoom to a hotspot with card placed nearby ──
  const focusHotspot = useCallback(
    (hotspot) => {
      setSelectedId(hotspot.id);
      selectedHotspotRef.current = hotspot;

      const vp = viewportRef.current;
      if (!vp) return;

      const vpW = vp.clientWidth;
      const vpH = vp.clientHeight;
      const wSize = worldSizeRef.current;

      const targetScale = Math.min(1.3, MAX_ZOOM);
      const hotspotWorldX = (hotspot.x / 100) * wSize.width;
      const hotspotWorldY = (hotspot.y / 100) * wSize.height;

      // Smart framing offset: frame the hotspot with comfortable room for the card
      const offsetX = hotspot.x > 50 ? vpW * 0.14 : -vpW * 0.14;
      let offsetY = 0;
      if (hotspot.y < 20) offsetY = vpH * 0.12;
      else if (hotspot.y > 70) offsetY = -vpH * 0.12;

      const targetX = vpW / 2 - hotspotWorldX * targetScale + offsetX;
      const targetY = vpH / 2 - hotspotWorldY * targetScale + offsetY;

      const clamped = clampTransform(targetX, targetY, targetScale);

      transformRef.current.scale = targetScale;
      transformRef.current.x = clamped.x;
      transformRef.current.y = clamped.y;

      // Calculate initial card position based on full destination transform (including scale)
      const initialPos = calculateCardPosition(hotspot, transformRef.current);
      setCardPos(initialPos);

      applyTransform(true, 0.7);
    },
    [clampTransform, calculateCardPosition, applyTransform]
  );

  // ── Hotspot click → zoom to component ──
  const handleHotspotClick = useCallback(
    (id) => {
      if (selectedId === id) {
        setSelectedId(null);
        return;
      }

      const hotspot = activeHotspots.find((h) => h.id === id);
      if (!hotspot) return;

      focusHotspot(hotspot);
    },
    [selectedId, focusHotspot]
  );

  const handleHotspotHover = useCallback(() => {}, []);

  const handleCloseInfoCard = useCallback(() => {
    setSelectedId(null);
  }, []);

  const handleSelectComponent = useCallback(
    (id) => {
      setIsMenuOpen(false);
      const hotspot = activeHotspots.find((h) => h.id === id);
      if (!hotspot) return;
      focusHotspot(hotspot);
    },
    [focusHotspot]
  );

  const handleToggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const handleCloseMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  // ── Control handlers ──
  const zoomCenter = useCallback(
    (delta) => {
      const t = transformRef.current;
      const vp = viewportRef.current;
      if (!vp) return;

      const vpW = vp.clientWidth;
      const vpH = vp.clientHeight;
      const oldScale = t.scale;
      const newScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, oldScale + delta));

      const cx = vpW / 2;
      const cy = vpH / 2;
      const worldX = (cx - t.x) / oldScale;
      const worldY = (cy - t.y) / oldScale;

      t.scale = newScale;
      t.x = cx - worldX * newScale;
      t.y = cy - worldY * newScale;

      applyTransform(true, 0.35);
    },
    [applyTransform]
  );

  const handleZoomIn = useCallback(() => zoomCenter(0.15), [zoomCenter]);
  const handleZoomOut = useCallback(() => zoomCenter(-0.15), [zoomCenter]);

  const handlePanLeft = useCallback(() => {
    transformRef.current.x += 120;
    applyTransform(true, 0.3);
  }, [applyTransform]);

  const handlePanRight = useCallback(() => {
    transformRef.current.x -= 120;
    applyTransform(true, 0.3);
  }, [applyTransform]);

  // ── Navigate between hotspots with arrows when a card is open ──
  const navigateHotspot = useCallback(
    (direction) => {
      if (!selectedId) return;
      const currentIndex = activeHotspots.findIndex((h) => h.id === selectedId);
      if (currentIndex === -1) return;

      let nextIndex;
      if (direction === 'next') {
        nextIndex = (currentIndex + 1) % activeHotspots.length;
      } else {
        nextIndex = (currentIndex - 1 + activeHotspots.length) % activeHotspots.length;
      }

      const nextHotspot = activeHotspots[nextIndex];
      focusHotspot(nextHotspot);
    },
    [selectedId, focusHotspot]
  );

  const handlePrevHotspot = useCallback(() => navigateHotspot('prev'), [navigateHotspot]);
  const handleNextHotspot = useCallback(() => navigateHotspot('next'), [navigateHotspot]);

  // Joystick continuous pan
  const handleJoystickPan = useCallback(
    (dx, dy) => {
      transformRef.current.x -= dx;
      transformRef.current.y -= dy;
      applyTransform(false);
    },
    [applyTransform]
  );

  const handleReset = useCallback(() => {
    setSelectedId(null);
    setIsMenuOpen(false);
    const vp = viewportRef.current;
    if (!vp) return;
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const wSize = worldSizeRef.current;

    transformRef.current = {
      x: (vpW - wSize.width) / 2,
      y: (vpH - wSize.height) / 2,
      scale: 1,
    };
    applyTransform(true, 0.6);
  }, [applyTransform]);

  // Click viewport background to deselect
  const handleViewportClick = useCallback(
    (e) => {
      if (e.target === viewportRef.current) {
        if (selectedId) setSelectedId(null);
        if (isMenuOpen) setIsMenuOpen(false);
      }
    },
    [selectedId, isMenuOpen]
  );

  // Double-click to reset
  const handleDoubleClick = useCallback(() => {
    if (isZoomTransitioningRef.current || detailHotspot) return;
    handleReset();
  }, [handleReset, detailHotspot]);

  // ── Cinematic Camera Push-In / Zoom-Through to Detail View ──
  const handleExploreComponent = useCallback((hotspot) => {
    const vp = viewportRef.current;
    if (!vp || !hotspot || isZoomTransitioningRef.current) return;

    isZoomTransitioningRef.current = true;
    const isMobile =
      typeof window !== "undefined" && window.innerWidth < 768;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
        false);

    const t = transformRef.current;
    const wSize = worldSizeRef.current;
    const hsX = t.x + (hotspot.x / 100) * wSize.width * t.scale;
    const hsY = t.y + (hotspot.y / 100) * wSize.height * t.scale;
    zoomFocalRef.current = { hsX, hsY };

    if (prefersReducedMotion) {
      setDetailHotspot(hotspot);
      isZoomTransitioningRef.current = false;
      return;
    }

    vp.style.transformOrigin = `${hsX.toFixed(1)}px ${hsY.toFixed(1)}px`;
    if (zoomTunnelRef.current) {
      zoomTunnelRef.current.style.setProperty("--tunnel-x", `${hsX.toFixed(1)}px`);
      zoomTunnelRef.current.style.setProperty("--tunnel-y", `${hsY.toFixed(1)}px`);
    }

    const controlEls = document.querySelectorAll(
      ".nav-controls, .zoom-controls, .explore-floating-dock"
    );
    const targetScale = isMobile ? 2.2 : 3.4;
    const fxState = { intensity: 0 };

    const tl = gsap.timeline({
      onComplete: () => {
        vp.style.filter = "";
        isZoomTransitioningRef.current = false;
      },
    });

    if (cardElementRef.current) {
      tl.to(
        cardElementRef.current,
        { opacity: 0, scale: 0.92, duration: 0.22, ease: "power2.in" },
        0
      );
    }

    tl.to(
      controlEls,
      { opacity: 0, duration: 0.22, ease: "power2.in" },
      0
    );

    tl.to(
      vp,
      {
        scale: targetScale,
        duration: isMobile ? 0.85 : 1.08,
        ease: "power3.inOut",
      },
      0.04
    );

    if (zoomTunnelRef.current) {
      tl.fromTo(
        zoomTunnelRef.current,
        { opacity: 0 },
        { opacity: isMobile ? 0.45 : 0.8, duration: 0.45, ease: "power2.in" },
        0.18
      );
      tl.to(
        zoomTunnelRef.current,
        { opacity: 0, duration: 0.36, ease: "power2.out" },
        0.66
      );
    }

    // Radial motion blur + RGB chromatic aberration during peak velocity (desktop)
    tl.to(
      fxState,
      {
        intensity: 1,
        duration: 0.42,
        ease: "power2.in",
        onUpdate: () => {
          const v = fxState.intensity;
          if (isMobile) {
            vp.style.filter = v > 0.05 ? `blur(${(v * 2.5).toFixed(1)}px)` : "";
          } else {
            blurFilterRef.current?.setAttribute("stdDeviation", (v * 3.2).toFixed(2));
            redShiftRef.current?.setAttribute("dx", (v * 5.5).toFixed(2));
            blueShiftRef.current?.setAttribute("dx", (-v * 5.5).toFixed(2));
            vp.style.filter = v > 0.03 ? "url(#zoom-cinema-fx)" : "";
          }
        },
      },
      0.16
    );

    tl.to(
      fxState,
      {
        intensity: 0,
        duration: 0.38,
        ease: "power2.out",
        onUpdate: () => {
          const v = fxState.intensity;
          if (isMobile) {
            vp.style.filter = v > 0.05 ? `blur(${(v * 2.5).toFixed(1)}px)` : "";
          } else {
            blurFilterRef.current?.setAttribute("stdDeviation", (v * 3.2).toFixed(2));
            redShiftRef.current?.setAttribute("dx", (v * 5.5).toFixed(2));
            blueShiftRef.current?.setAttribute("dx", (-v * 5.5).toFixed(2));
            vp.style.filter = v > 0.03 ? "url(#zoom-cinema-fx)" : "";
          }
        },
      },
      0.6
    );

    tl.call(
      () => {
        setDetailHotspot(hotspot);
        requestAnimationFrame(() => {
          if (detailViewRef.current) {
            gsap.fromTo(
              detailViewRef.current,
              { opacity: 0, scale: 0.92 },
              { opacity: 1, scale: 1, duration: 0.44, ease: "power2.out" }
            );
          }
        });
      },
      null,
      0.66
    );
  }, []);

  // ── Reverse Camera Zoom-Out Back to Ecosystem ──
  const handleDetailBack = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp || isZoomTransitioningRef.current) return;

    isZoomTransitioningRef.current = true;
    const isMobile =
      typeof window !== "undefined" && window.innerWidth < 768;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ??
        false);

      if (prefersReducedMotion) {
        if (selectedHotspotRef.current) {
          setCardPos(
            calculateCardPosition(selectedHotspotRef.current, transformRef.current)
          );
        }
        setDetailHotspot(null);
        requestAnimationFrame(updateCardPos);
        isZoomTransitioningRef.current = false;
        return;
      }

      const { hsX, hsY } = zoomFocalRef.current;
      vp.style.transformOrigin = `${hsX.toFixed(1)}px ${hsY.toFixed(1)}px`;

      const controlEls = document.querySelectorAll(
        ".nav-controls, .zoom-controls, .explore-floating-dock"
      );
      const fxState = { intensity: 0 };

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(vp, { clearProps: "transform,transformOrigin,filter" });
          if (selectedHotspotRef.current) {
            setCardPos(
              calculateCardPosition(
                selectedHotspotRef.current,
                transformRef.current
              )
            );
          }
          setDetailHotspot(null);
          isZoomTransitioningRef.current = false;
        },
      });

    if (detailViewRef.current) {
      tl.to(
        detailViewRef.current,
        { opacity: 0, scale: 0.92, duration: 0.28, ease: "power2.in" },
        0
      );
    }

    tl.to(
      vp,
      {
        scale: 1,
        duration: isMobile ? 0.72 : 0.92,
        ease: "power3.inOut",
      },
      0.06
    );

    tl.to(
      fxState,
      {
        intensity: 0.85,
        duration: 0.34,
        ease: "power2.in",
        onUpdate: () => {
          const v = fxState.intensity;
          if (isMobile) {
            vp.style.filter = v > 0.05 ? `blur(${(v * 2.2).toFixed(1)}px)` : "";
          } else {
            blurFilterRef.current?.setAttribute("stdDeviation", (v * 2.8).toFixed(2));
            redShiftRef.current?.setAttribute("dx", (v * 4.5).toFixed(2));
            blueShiftRef.current?.setAttribute("dx", (-v * 4.5).toFixed(2));
            vp.style.filter = v > 0.03 ? "url(#zoom-cinema-fx)" : "";
          }
        },
      },
      0.12
    );

    tl.to(
      fxState,
      {
        intensity: 0,
        duration: 0.36,
        ease: "power2.out",
        onUpdate: () => {
          const v = fxState.intensity;
          if (isMobile) {
            vp.style.filter = v > 0.05 ? `blur(${(v * 2.2).toFixed(1)}px)` : "";
          } else {
            blurFilterRef.current?.setAttribute("stdDeviation", (v * 2.8).toFixed(2));
            redShiftRef.current?.setAttribute("dx", (v * 4.5).toFixed(2));
            blueShiftRef.current?.setAttribute("dx", (-v * 4.5).toFixed(2));
            vp.style.filter = v > 0.03 ? "url(#zoom-cinema-fx)" : "";
          }
        },
      },
      0.52
    );

    tl.to(
      controlEls,
      { opacity: 1, duration: 0.3, ease: "power2.out" },
      0.66
    );
  }, [calculateCardPosition, updateCardPos]);

  // Sync InfoCard position whenever it mounts or re-mounts after closing detail view
  useEffect(() => {
    if (selectedHotspot && !detailHotspot) {
      updateCardPos();
    }
  }, [selectedHotspot, detailHotspot, updateCardPos]);

  // Close full-screen detail view on Escape
  useEffect(() => {
    if (!detailHotspot) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleDetailBack();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailHotspot, handleDetailBack]);

  const introClass = !introComplete
    ? "ecosystem-intro-blur"
    : "ecosystem-intro-revealed";

  return (
    <div className="app-container">
      <div className={`ecosystem-window ${introClass}`}>
        {/* Loading */}
        {!isLoaded && (
          <div className="loading-screen">
            <div className="loading-spinner" />
            <div className="loading-text">Loading Ecosystem</div>
          </div>
        )}

        {/* Viewport */}
        <div
          ref={viewportRef}
          className="ecosystem-viewport"
          onClick={handleViewportClick}
          onDoubleClick={handleDoubleClick}
        >
          <World
            ref={worldRef}
            imageSrc={activeImageSrc}
            selectedId={selectedId}
            worldScale={worldScale}
            onHotspotClick={handleHotspotClick}
            onHotspotHover={handleHotspotHover}
            onImageLoad={handleImageLoad}
            showHotspots={false}
          />
        </div>

        {/* Post-scroll volumetric cloud layer above ecosystem image */}
        <VolumetricCloudOverlay visible={introComplete} />

        {/* Hotspots rendered ABOVE the cloud layer */}
        <div
          ref={hotspotStageRef}
          className="world-container world-hotspot-stage"
        >
          <HotspotLayer
            hotspots={activeHotspots}
            selectedId={selectedId}
            worldScale={worldScale}
            onHotspotClick={handleHotspotClick}
            onHotspotHover={handleHotspotHover}
          />
        </div>

        {/* Navigation Joystick — bottom left */}
        <NavigationControls onPan={handleJoystickPan} />

        {/* Explore Floating Dock — bottom center */}
        <ExploreDock
          isOpen={isMenuOpen}
          onToggle={handleToggleMenu}
          onReset={handleReset}
        />

        {/* Zoom + Pan Controls — bottom right */}
        <ZoomControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onPanLeft={handlePanLeft}
          onPanRight={handlePanRight}
          onPrevHotspot={handlePrevHotspot}
          onNextHotspot={handleNextHotspot}
          hasActiveCard={!!selectedId}
          onReset={handleReset}
        />

        {/* Explore Ecosystem Centered Glassmorphism Menu */}
        <ExploreMenu
          isOpen={isMenuOpen}
          onClose={handleCloseMenu}
          onSelect={handleSelectComponent}
          activeId={selectedId}
          hotspots={ecosystemData ? activeHotspots : undefined}
          onAdminLogin={onAdminLogin}
        />

        {/* Info Card */}
        {selectedHotspot && !detailHotspot && (
          <InfoCard
            ref={cardElementRef}
            hotspot={selectedHotspot}
            initialPos={cardPos}
            onClose={handleCloseInfoCard}
            onExploreComponent={handleExploreComponent}
          />
        )}

        {/* Radial speed-tunnel & SVG Chromatic Aberration / Motion Blur defs */}
        <div ref={zoomTunnelRef} className="zoom-tunnel-overlay" aria-hidden="true" />
        <svg className="zoom-fx-svg-defs" aria-hidden="true">
          <defs>
            <filter id="zoom-cinema-fx" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur ref={blurFilterRef} in="SourceGraphic" stdDeviation="0" result="blurred" />
              <feColorMatrix
                in="blurred"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="redOnly"
              />
              <feOffset ref={redShiftRef} in="redOnly" dx="0" dy="0" result="redShifted" />
              <feColorMatrix
                in="blurred"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="greenOnly"
              />
              <feColorMatrix
                in="blurred"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="blueOnly"
              />
              <feOffset ref={blueShiftRef} in="blueOnly" dx="0" dy="0" result="blueShifted" />
              <feBlend in="redShifted" in2="greenOnly" mode="screen" result="rg" />
              <feBlend in="rg" in2="blueShifted" mode="screen" />
            </filter>
          </defs>
        </svg>

        {/* Full-Screen Component Detail View */}
        {detailHotspot && (
          <ComponentDetailView
            ref={detailViewRef}
            hotspot={detailHotspot}
            onBack={handleDetailBack}
          />
        )}
      </div>
    </div>
  );
}
