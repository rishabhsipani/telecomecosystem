import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import colourImage from "../assets/telecom-ecosystem.jpg";
import {
  boundaryVertexShader,
  boundaryFragmentShader,
} from "../shaders/boundaryWave";
import "../styles/radial-reveal.css";

gsap.registerPlugin(ScrollTrigger);

const IMG_W = 1672;
const IMG_H = 941;
const IMG_ASPECT = IMG_W / IMG_H;
const START_RADIUS = -0.18;
const END_RADIUS = Math.hypot(0.5 * IMG_ASPECT, 0.5) + 0.22;

export default function RadialColourReveal() {
  const scrollerRef = useRef(null);
  const spacerRef = useRef(null);
  const frameRef = useRef(null);
  const revealCanvasRef = useRef(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const spacer = spacerRef.current;
    const frame = frameRef.current;
    const revealCanvas = revealCanvasRef.current;
    if (!scroller || !spacer || !frame || !revealCanvas) return;

    const state = { progress: 0 };

    const uniforms = {
      uTexture: { value: null },
      uAspect: { value: IMG_ASPECT },
      uRadius: { value: START_RADIUS },
      uEdgeOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    let renderer = null;
    let scene = null;
    let camera = null;
    let geometry = null;
    let material = null;
    let tex = null;
    let rafId = null;

    const render = () => {
      if (renderer && scene && camera && uniforms.uTexture.value) {
        renderer.render(scene, camera);
      }
    };

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: revealCanvas,
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
      });
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      geometry = new THREE.PlaneGeometry(2, 2);
      material = new THREE.ShaderMaterial({
        vertexShader: boundaryVertexShader,
        fragmentShader: boundaryFragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });
      const quad = new THREE.Mesh(geometry, material);
      quad.frustumCulled = false;
      scene.add(quad);

      const loader = new THREE.TextureLoader();
      tex = loader.load(colourImage, (loaded) => {
        loaded.colorSpace = THREE.NoColorSpace;
        loaded.minFilter = THREE.LinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.generateMipmaps = false;
        uniforms.uTexture.value = loaded;
        render();
      });

      let lastTime = performance.now();
      const animate = (now) => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) * 0.001, 0.05);
        lastTime = now;
        uniforms.uTime.value += dt;
        render();
      };
      rafId = requestAnimationFrame(animate);
    } catch {
      renderer = null;
    }

    const syncFrameSize = () => {
      const vpW = window.innerWidth;
      const vpH = window.innerHeight;
      const scale = Math.max(vpW / IMG_W, vpH / IMG_H);
      const w = IMG_W * scale;
      const h = IMG_H * scale;
      frame.style.width = `${w}px`;
      frame.style.height = `${h}px`;
      frame.style.left = `${(vpW - w) / 2}px`;
      frame.style.top = `${(vpH - h) / 2}px`;

      if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(
          Math.max(1, Math.floor(w)),
          Math.max(1, Math.floor(h)),
          false
        );
        render();
      }
    };

    syncFrameSize();
    window.addEventListener("resize", syncFrameSize);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: spacer,
        scroller,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.7,
      },
    });

    tl.to(state, {
      progress: 1,
      ease: "power1.inOut",
      duration: 1,
      onUpdate: () => {
        const p = state.progress;
        uniforms.uRadius.value =
          START_RADIUS + p * (END_RADIUS - START_RADIUS);
        const fade = Math.sin(Math.min(Math.max(p, 0), 1) * Math.PI);
        uniforms.uEdgeOpacity.value =
          p > 0.002 && p < 0.998 ? fade * 0.85 : 0.0;
      },
    });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncFrameSize);
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => st.kill());
      renderer?.dispose();
      geometry?.dispose();
      material?.dispose();
      tex?.dispose();
    };
  }, []);

  return (
    <div ref={scrollerRef} className="radial-reveal-scroller">
      <section className="radial-reveal-stage">
        <div ref={frameRef} className="radial-reveal-frame">
          <img
            src={colourImage}
            alt="Telecom Ecosystem (Grayscale)"
            className="radial-reveal-base-img"
            draggable={false}
          />

          <canvas
            ref={revealCanvasRef}
            className="radial-webgl-canvas"
            aria-hidden="true"
          />
        </div>

        <div className="radial-reveal-hint" aria-hidden="true">
          Scroll to reveal colour
        </div>
      </section>

      <div ref={spacerRef} className="radial-reveal-spacer" />
    </div>
  );
}
