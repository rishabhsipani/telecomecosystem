import { useEffect, useRef, useCallback, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ecosystemImage from "../assets/telecom-ecosystem.jpg";
import {
  cloudVertexShader,
  cloudFragmentShader,
  createCloudNoiseTexture,
} from "../shaders/volumetricClouds";
import {
  boundaryVertexShader,
  boundaryFragmentShader,
} from "../shaders/boundaryWave";

gsap.registerPlugin(ScrollTrigger);

const FULL_TITLE = "Telecom Ecosystem";
const IMG_W = 1672;
const IMG_H = 941;
const IMG_ASPECT = IMG_W / IMG_H;
const START_RADIUS = -0.14;
const END_RADIUS = Math.hypot(0.5 * IMG_ASPECT, 0.5) + 0.18;

function detectMobileDevice() {
  if (typeof window === "undefined") return false;
  const narrow = window.innerWidth < 768;
  const coarseTablet =
    window.matchMedia?.("(pointer: coarse)")?.matches &&
    window.innerWidth < 1024;
  return Boolean(narrow || coarseTablet);
}

export default function CloudIntro({ onIntroComplete }) {
  const scrollContainerRef = useRef(null);
  const scrollSpacerRef = useRef(null);
  const stageRef = useRef(null);
  const artworkFrameRef = useRef(null);
  const washedImgRef = useRef(null);
  const revealCanvasRef = useRef(null);
  const cloudContainerRef = useRef(null);
  const canvasRef = useRef(null);
  const titleRef = useRef(null);
  const scrollHintRef = useRef(null);
  const isCompleteRef = useRef(false);
  const isFallbackRef = useRef(false);
  const [typedCount, setTypedCount] = useState(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return FULL_TITLE.length;
    }
    return 0;
  });

  // Typewriter effect on initial screen load
  useEffect(() => {
    if (typedCount >= FULL_TITLE.length) return;
    const delay = typedCount === 0 ? 140 : 58;
    const timer = window.setTimeout(() => {
      setTypedCount((c) => Math.min(FULL_TITLE.length, c + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [typedCount]);

  const handleScrollHintClick = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.clientHeight,
        behavior: "smooth",
      });
    }
  }, []);

  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    const scrollSpacer = scrollSpacerRef.current;
    const stage = stageRef.current;
    const artworkFrame = artworkFrameRef.current;
    const washedImg = washedImgRef.current;
    const revealCanvas = revealCanvasRef.current;
    const cloudContainer = cloudContainerRef.current;
    const canvas = canvasRef.current;
    const title = titleRef.current;
    const scrollHint = scrollHintRef.current;

    if (
      !scrollEl ||
      !scrollSpacer ||
      !stage ||
      !artworkFrame ||
      !washedImg ||
      !revealCanvas ||
      !cloudContainer ||
      !canvas ||
      !title
    ) {
      return;
    }

    const controlEls = document.querySelectorAll(
      ".nav-controls, .zoom-controls, .explore-floating-dock"
    );
    const hotspotLayer = document.querySelector(".hotspot-layer");

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    const scrollState = {
      cloudScroll: 0,
      cloudOpacity: 1,
      revealProgress: 0,
    };

    // ── Multicolour WebGL Scroll-Reveal Layer (independent of white clouds) ──
    const revealUniforms = {
      uTexture: { value: null },
      uAspect: { value: IMG_ASPECT },
      uRadius: { value: START_RADIUS },
      uEdgeOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    let revealRenderer = null;
    let revealScene = null;
    let revealCamera = null;
    let revealGeo = null;
    let revealMat = null;
    let revealTex = null;

    const renderReveal = () => {
      if (revealRenderer && revealScene && revealCamera && revealUniforms.uTexture.value) {
        revealRenderer.render(revealScene, revealCamera);
      }
    };

    try {
      revealRenderer = new THREE.WebGLRenderer({
        canvas: revealCanvas,
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
      });
      revealRenderer.setClearColor(0x000000, 0);
      revealScene = new THREE.Scene();
      revealCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      revealGeo = new THREE.PlaneGeometry(2, 2);
      revealMat = new THREE.ShaderMaterial({
        vertexShader: boundaryVertexShader,
        fragmentShader: boundaryFragmentShader,
        uniforms: revealUniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });
      const rQuad = new THREE.Mesh(revealGeo, revealMat);
      rQuad.frustumCulled = false;
      revealScene.add(rQuad);

      const loader = new THREE.TextureLoader();
      revealTex = loader.load(ecosystemImage, (tex) => {
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        revealUniforms.uTexture.value = tex;
        renderReveal();
      });
    } catch {
      revealRenderer = null;
    }

    const applyRevealProgress = () => {
      const p = scrollState.revealProgress;
      revealUniforms.uRadius.value =
        START_RADIUS + p * (END_RADIUS - START_RADIUS);
      const fade = Math.sin(Math.min(Math.max(p, 0), 1) * Math.PI);
      revealUniforms.uEdgeOpacity.value = p > 0.002 && p < 0.998 ? fade * 0.85 : 0.0;
    };

    // Match EcosystemViewer cover sizing so handover has zero jump
    const syncArtworkSize = () => {
      const vpW = window.innerWidth;
      const vpH = window.innerHeight;
      const scale = Math.max(vpW / IMG_W, vpH / IMG_H);
      const w = IMG_W * scale;
      const h = IMG_H * scale;
      artworkFrame.style.width = `${w}px`;
      artworkFrame.style.height = `${h}px`;
      artworkFrame.style.left = `${(vpW - w) / 2}px`;
      artworkFrame.style.top = `${(vpH - h) / 2}px`;

      if (revealRenderer) {
        revealRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        revealRenderer.setSize(
          Math.max(1, Math.floor(w)),
          Math.max(1, Math.floor(h)),
          false
        );
        renderReveal();
      }
    };

    syncArtworkSize();

    // ── Three.js Volumetric Cloud Layer ──────────────────────────────
    const isMobile = detectMobileDevice();
    const renderScale = isMobile ? 0.6 : 0.85;
    const maxDpr = isMobile ? 1 : 1.5;

    let renderer = null;
    let scene = null;
    let camera = null;
    let geometry = null;
    let material = null;
    let noiseTexture = null;
    let rafId = null;

    const uniforms = {
      uNoiseTex: { value: null },
      uTime: { value: 12.0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uScroll: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };

    const isTouchDevice =
      window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    const targetMouse = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      if (e.pointerType !== "mouse") return;
      targetMouse.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetMouse.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };
    const handlePointerLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };
    if (!isTouchDevice && !prefersReducedMotion) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.addEventListener("mouseleave", handlePointerLeave);
    }

    try {
      noiseTexture = createCloudNoiseTexture(128);
      uniforms.uNoiseTex.value = noiseTexture;

      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: isMobile ? "low-power" : "high-performance",
        premultipliedAlpha: false,
      });
      renderer.setClearColor(0x000000, 0);

      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      geometry = new THREE.PlaneGeometry(2, 2);
      material = new THREE.ShaderMaterial({
        vertexShader: cloudVertexShader,
        fragmentShader: cloudFragmentShader,
        uniforms,
        defines: {
          IS_MOBILE: isMobile ? 1 : 0,
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });

      const quad = new THREE.Mesh(geometry, material);
      quad.frustumCulled = false;
      scene.add(quad);

      const handleCloudResize = () => {
        if (!renderer) return;
        const width = cloudContainer.clientWidth || window.innerWidth;
        const height = cloudContainer.clientHeight || window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const renderW = Math.max(1, Math.floor(width * renderScale));
        const renderH = Math.max(1, Math.floor(height * renderScale));

        renderer.setPixelRatio(dpr);
        renderer.setSize(renderW, renderH, false);
        uniforms.uResolution.value.set(renderW * dpr, renderH * dpr);
      };

      handleCloudResize();
      window.addEventListener("resize", handleCloudResize);
      renderer._cleanupResize = () => {
        window.removeEventListener("resize", handleCloudResize);
      };

      if (prefersReducedMotion) {
        renderer.render(scene, camera);
        renderReveal();
      } else {
        let lastTime = performance.now();
        const animate = (now) => {
          rafId = requestAnimationFrame(animate);
          const dt = Math.min((now - lastTime) * 0.001, 0.05);
          lastTime = now;
          uniforms.uTime.value += dt;
          revealUniforms.uTime.value += dt;
          if (!isTouchDevice) {
            const ease = 1 - Math.exp(-dt * 4.5);
            uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * ease;
            uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * ease;
          }
          renderer.render(scene, camera);
          renderReveal();
        };
        rafId = requestAnimationFrame(animate);
      }
    } catch {
      isFallbackRef.current = true;
      cloudContainer.classList.add("cloud-fallback-fog");
    }

    const handleWindowResize = () => {
      syncArtworkSize();
    };
    window.addEventListener("resize", handleWindowResize);

    // ── GSAP ScrollTrigger Cloud Dispersal & Multicolour Reveal ──────
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: scrollSpacer,
        scroller: scrollEl,
        start: "top top",
        end: "bottom bottom",
        scrub: prefersReducedMotion ? 0.15 : 0.75,
        onUpdate: (self) => {
          const p = self.progress;

          if (controlEls.length > 0) {
            const cp = Math.max(0, (p - 0.75) / 0.25);
            controlEls.forEach((el) => {
              el.style.opacity = cp;
              el.style.pointerEvents = cp > 0.5 ? "auto" : "none";
            });
          }

          if (hotspotLayer) {
            hotspotLayer.style.opacity = Math.max(0, (p - 0.85) / 0.15);
          }

          if (p >= 0.985 && !isCompleteRef.current) {
            isCompleteRef.current = true;
            controlEls.forEach((el) => {
              el.style.opacity = "";
              el.style.pointerEvents = "";
            });
            if (hotspotLayer) hotspotLayer.style.opacity = "";
            onIntroComplete();
          }
        },
      },
    });

    // Clouds disperse upward/outward and clear smoothly early so colour reveal is visible
    tl.to(
      scrollState,
      {
        cloudScroll: 1,
        ease: "power1.out",
        duration: 0.7,
        onUpdate: () => {
          uniforms.uScroll.value = scrollState.cloudScroll;
          if (prefersReducedMotion && renderer && scene && camera) {
            renderer.render(scene, camera);
          }
        },
      },
      0
    );

    tl.to(
      scrollState,
      {
        cloudOpacity: 0,
        ease: "power2.out",
        duration: 0.65,
        onUpdate: () => {
          uniforms.uOpacity.value = scrollState.cloudOpacity;
          if (isFallbackRef.current) {
            cloudContainer.style.opacity = String(scrollState.cloudOpacity);
          }
          if (prefersReducedMotion && renderer && scene && camera) {
            renderer.render(scene, camera);
          }
        },
      },
      0
    );

    tl.to(
      title,
      {
        y: prefersReducedMotion ? -24 : -90,
        opacity: 0,
        ease: "power2.out",
        duration: 0.4,
      },
      0
    );

    if (scrollHint) {
      tl.to(scrollHint, { opacity: 0, ease: "power1.out", duration: 0.15 }, 0);
    }

    // Multicolour WebGL scroll-scrubbed reveal: 0% grayscale -> 25/50/75% progressive -> 100% full colour
    tl.to(
      scrollState,
      {
        revealProgress: 1,
        ease: "none",
        duration: 0.95,
        onUpdate: () => {
          applyRevealProgress();
          if (prefersReducedMotion) renderReveal();
        },
      },
      0
    );

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleWindowResize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => st.kill());
      if (renderer) {
        renderer._cleanupResize?.();
        renderer.dispose();
      }
      geometry?.dispose();
      material?.dispose();
      noiseTexture?.dispose();
      revealRenderer?.dispose();
      revealGeo?.dispose();
      revealMat?.dispose();
      revealTex?.dispose();
    };
  }, [onIntroComplete]);

  return (
    <div ref={scrollContainerRef} className="intro-scroll-container">
      <section ref={stageRef} className="reveal-pinned-stage">
        {/* Original ecosystem artwork with multicolour WebGL scroll-reveal */}
        <div ref={artworkFrameRef} className="reveal-artwork-frame">
          <img
            ref={washedImgRef}
            src={ecosystemImage}
            alt=""
            aria-hidden="true"
            className="reveal-img-washed"
            draggable={false}
          />
          <canvas
            ref={revealCanvasRef}
            className="reveal-webgl-canvas"
            aria-hidden="true"
          />
        </div>

        {/* Separate transparent Three.js volumetric cloud canvas (upper 35-45%) */}
        <div ref={cloudContainerRef} className="cloud-layer-container">
          <canvas
            ref={canvasRef}
            className="cloud-webgl-canvas"
            aria-hidden="true"
          />
        </div>

        {/* Title above clouds */}
        <div ref={titleRef} className="intro-title-container">
          <h1 className="intro-title" aria-label={FULL_TITLE}>
            <span>{FULL_TITLE.slice(0, typedCount)}</span>
            <span
              className={`intro-title-cursor${
                typedCount >= FULL_TITLE.length ? " intro-title-cursor--done" : ""
              }`}
              aria-hidden="true"
            />
          </h1>
        </div>

        {/* Scroll hint */}
        <div
          ref={scrollHintRef}
          className="intro-scroll-hint"
          onClick={handleScrollHintClick}
          role="button"
          tabIndex={0}
          aria-label="Scroll to explore"
        >
          <div className="scroll-hint-line" />
          <span className="scroll-hint-text">Scroll to explore</span>
        </div>
      </section>

      <div ref={scrollSpacerRef} className="intro-scroll-spacer" />
    </div>
  );
}
