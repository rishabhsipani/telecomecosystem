import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createCloudNoiseTexture } from "../shaders/volumetricClouds";
import {
  postCloudVertexShader,
  postCloudFragmentShader,
} from "../shaders/postScrollClouds";

function detectMobileDevice() {
  if (typeof window === "undefined") return false;
  const narrow = window.innerWidth < 768;
  const coarseTablet =
    window.matchMedia?.("(pointer: coarse)")?.matches &&
    window.innerWidth < 1024;
  return Boolean(narrow || coarseTablet);
}

export default function VolumetricCloudOverlay({ visible }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!visible) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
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
      uTime: { value: 24.0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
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
        vertexShader: postCloudVertexShader,
        fragmentShader: postCloudFragmentShader,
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

      const handleResize = () => {
        if (!renderer) return;
        const width = container.clientWidth || window.innerWidth;
        const height = container.clientHeight || window.innerHeight;
        const renderW = Math.max(1, Math.floor(width * renderScale));
        const renderH = Math.max(1, Math.floor(height * renderScale));
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
        renderer.setSize(renderW, renderH, false);
        uniforms.uResolution.value.set(renderW, renderH);
      };

      handleResize();
      window.addEventListener("resize", handleResize);
      renderer._cleanupResize = () => {
        window.removeEventListener("resize", handleResize);
      };

      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      } else {
        let lastTime = performance.now();
        const animate = (now) => {
          rafId = requestAnimationFrame(animate);
          const dt = Math.min((now - lastTime) * 0.001, 0.05);
          lastTime = now;
          uniforms.uTime.value += dt;
          if (!isTouchDevice) {
            const ease = 1 - Math.exp(-dt * 4.5);
            uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * ease;
            uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * ease;
          }
          renderer.render(scene, camera);
        };
        rafId = requestAnimationFrame(animate);
      }
    } catch {
      // Graceful no-op if WebGL is unavailable
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
      if (renderer) {
        renderer._cleanupResize?.();
        renderer.dispose();
      }
      geometry?.dispose();
      material?.dispose();
      noiseTexture?.dispose();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={containerRef}
      className="post-scroll-cloud-overlay"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="post-scroll-cloud-canvas" />
    </div>
  );
}
