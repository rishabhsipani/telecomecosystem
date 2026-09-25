import { useEffect, useRef, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import denseCloud1 from "../assets/clouds/dense cloud 1.png";
import denseCloud2 from "../assets/clouds/dense cloud 2.png";
import denseCloud3 from "../assets/clouds/dense cloud 3.png";
import lightCloud1 from "../assets/clouds/light cloud 1.png";
import lightCloud2 from "../assets/clouds/light cloud 2.png";
import lightCloud3 from "../assets/clouds/light cloud 3.png";
import lightCloud4 from "../assets/clouds/light cloud 4.png";
import longCluster from "../assets/clouds/long cloude cluster.png";
import mediumDense1 from "../assets/clouds/mediu dense cloud 1.png";

gsap.registerPlugin(ScrollTrigger);

/*
 * Each cloud has TWO nested DOM nodes:
 *   <div .cloud-drift-wrap>  → rightward drift (GSAP fromTo, repeat:-1)
 *     <img .cloud-element>   → scroll-reveal fadeout (ScrollTrigger, ease-in opacity)
 *
 * DRIFT: every cloud drifts RIGHT at very slow, constant speed.
 *   It travels from x = -range  →  x = +range  (range ≈ 80vw).
 *   On repeat GSAP snaps back to -range — invisible because it's
 *   off-screen left. progress(random) spreads clouds across the
 *   viewport so the screen is full from the first frame.
 *
 * SCROLL REVEAL:
 *   - The intro viewport is FIXED: NO vertical scroll translation!
 *   - Clouds smoothly fade to opacity 0 with an ease-in curve.
 *   - The telecom ecosystem image ZOOMS IN (0.94 → 1.00) and unblurs
 *     (14px → 0px) to create a breathtaking dive into the world.
 */

const ASSETS = {
  d1: denseCloud1,   // 830 × 266
  d2: denseCloud2,   // 814 × 267
  d3: denseCloud3,   // 662 × 298
  m1: mediumDense1,  // 753 × 179
  lc: longCluster,   // 2185 × 238
  l1: lightCloud1,   // 459 × 102
  l2: lightCloud2,   // 728 × 106
  l3: lightCloud3,   // 604 × 111
  l4: lightCloud4,   // 599 × 122
};

// speed = seconds for one full left→right traverse (very slow, cinematic drift)
// Foreground (layer 3) is fastest, background (layer 0) is slowest.
const CLOUD_LAYERS = [

  // ═══════════ LAYER 0 · BACKGROUND MIST (z:1) ═══════════
  // Very large, very faint, heavy blur — barely visible wisps
  { src: ASSETS.lc, layer: 0, top: "2%",   w: "min(2100px,110vw)", opacity: 0.10, blur: 9,  speed: 200, vY: 6 },
  { src: ASSETS.lc, layer: 0, top: "30%",  w: "min(2100px,115vw)", opacity: 0.12, blur: 8,  speed: 220, vY: 5, flip: true },
  { src: ASSETS.lc, layer: 0, top: "55%",  w: "min(2100px,108vw)", opacity: 0.11, blur: 9,  speed: 195, vY: 7 },
  { src: ASSETS.l2, layer: 0, top: "75%",  w: "min(700px,50vw)",   opacity: 0.09, blur: 10, speed: 185, vY: 4 },
  { src: ASSETS.lc, layer: 0, top: "88%",  w: "min(2100px,112vw)", opacity: 0.13, blur: 8,  speed: 210, vY: 5, flip: true },

  // ═══════════ LAYER 1 · LIGHT WISPS (z:5) ═══════════
  { src: ASSETS.l3, layer: 1, top: "3%",   w: "min(580px,42vw)",  opacity: 0.28, blur: 3,  speed: 130, vY: 10 },
  { src: ASSETS.l4, layer: 1, top: "15%",  w: "min(560px,40vw)",  opacity: 0.25, blur: 2.5,speed: 140, vY: 8, flip: true },
  { src: ASSETS.l1, layer: 1, top: "28%",  w: "min(430px,32vw)",  opacity: 0.22, blur: 4,  speed: 120, vY: 7 },
  { src: ASSETS.l2, layer: 1, top: "40%",  w: "min(700px,48vw)",  opacity: 0.24, blur: 3,  speed: 150, vY: 9, flip: true },
  { src: ASSETS.l3, layer: 1, top: "52%",  w: "min(560px,40vw)",  opacity: 0.20, blur: 3.5,speed: 135, vY: 6 },
  { src: ASSETS.l4, layer: 1, top: "63%",  w: "min(550px,38vw)",  opacity: 0.26, blur: 2,  speed: 155, vY: 10 },
  { src: ASSETS.l1, layer: 1, top: "74%",  w: "min(420px,30vw)",  opacity: 0.18, blur: 4,  speed: 115, vY: 5, flip: true },
  { src: ASSETS.l2, layer: 1, top: "85%",  w: "min(680px,46vw)",  opacity: 0.22, blur: 3,  speed: 160, vY: 8 },

  // ═══════════ LAYER 2 · DENSE CLOUDS (z:10) ═══════════
  { src: ASSETS.d1, layer: 2, top: "5%",   w: "min(800px,52vw)",  opacity: 0.52, blur: 0.5,speed: 90,  vY: 12 },
  { src: ASSETS.d2, layer: 2, top: "18%",  w: "min(780px,50vw)",  opacity: 0.48, blur: 0.5,speed: 100, vY: 10, flip: true },
  { src: ASSETS.m1, layer: 2, top: "32%",  w: "min(720px,48vw)",  opacity: 0.45, blur: 1,  speed: 85,  vY: 8 },
  { src: ASSETS.d3, layer: 2, top: "44%",  w: "min(640px,44vw)",  opacity: 0.42, blur: 0.5,speed: 105, vY: 11 },
  { src: ASSETS.d1, layer: 2, top: "56%",  w: "min(780px,50vw)",  opacity: 0.40, blur: 1,  speed: 80,  vY: 9, flip: true },
  { src: ASSETS.d2, layer: 2, top: "68%",  w: "min(800px,52vw)",  opacity: 0.46, blur: 0.5,speed: 95,  vY: 13 },
  { src: ASSETS.m1, layer: 2, top: "78%",  w: "min(700px,46vw)",  opacity: 0.38, blur: 1,  speed: 85,  vY: 7, flip: true },
  { src: ASSETS.d3, layer: 2, top: "88%",  w: "min(640px,44vw)",  opacity: 0.44, blur: 0.5,speed: 100, vY: 10 },

  // ═══════════ LAYER 3 · FOREGROUND FOG (z:15) ═══════════
  { src: ASSETS.d2, layer: 3, top: "2%",   w: "min(800px,55vw)",  opacity: 0.68, blur: 0,  speed: 60,  vY: 6 },
  { src: ASSETS.d3, layer: 3, top: "12%",  w: "min(650px,46vw)",  opacity: 0.58, blur: 0,  speed: 65,  vY: 8, flip: true },
  { src: ASSETS.d1, layer: 3, top: "24%",  w: "min(780px,52vw)",  opacity: 0.62, blur: 0,  speed: 55,  vY: 10 },
  { src: ASSETS.m1, layer: 3, top: "36%",  w: "min(740px,50vw)",  opacity: 0.55, blur: 0,  speed: 72,  vY: 7, flip: true },
  { src: ASSETS.d2, layer: 3, top: "48%",  w: "min(780px,54vw)",  opacity: 0.60, blur: 0,  speed: 58,  vY: 9 },
  { src: ASSETS.lc, layer: 3, top: "58%",  w: "min(2100px,110vw)",opacity: 0.78, blur: 0,  speed: 75,  vY: 4 },
  { src: ASSETS.d3, layer: 3, top: "65%",  w: "min(650px,48vw)",  opacity: 0.64, blur: 0,  speed: 63,  vY: 8, flip: true },
  { src: ASSETS.m1, layer: 3, top: "74%",  w: "min(720px,50vw)",  opacity: 0.70, blur: 0,  speed: 52,  vY: 6 },
  { src: ASSETS.d1, layer: 3, top: "82%",  w: "min(800px,55vw)",  opacity: 0.65, blur: 0,  speed: 68,  vY: 10 },
  { src: ASSETS.d2, layer: 3, top: "90%",  w: "min(760px,52vw)",  opacity: 0.72, blur: 0,  speed: 50,  vY: 5, flip: true },
];

// Deterministic pseudo-random from index
function seededRandom(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export default function CloudIntro({ onIntroComplete }) {
  const scrollContainerRef = useRef(null);
  const scrollSpacerRef = useRef(null);
  const introRef = useRef(null);
  const titleRef = useRef(null);
  const cloudContainerRef = useRef(null);
  const driftWrapRefs = useRef([]);
  const cloudImgRefs = useRef([]);
  const tweensRef = useRef([]);
  const isCompleteRef = useRef(false);
  const scrollHintRef = useRef(null);

  const setDriftRef = useCallback((el, idx) => { driftWrapRefs.current[idx] = el; }, []);
  const setImgRef  = useCallback((el, idx) => { cloudImgRefs.current[idx] = el; }, []);

  const handleScrollHintClick = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.clientHeight,
        behavior: "smooth",
      });
    }
  }, []);

  useEffect(() => {
    const intro = introRef.current;
    const title = titleRef.current;
    const container = cloudContainerRef.current;
    const scrollEl = scrollContainerRef.current;
    const scrollSpacer = scrollSpacerRef.current;
    const scrollHint = scrollHintRef.current;
    if (!intro || !title || !container || !scrollEl || !scrollSpacer) return;

    const driftWraps = driftWrapRefs.current.filter(Boolean);
    const cloudImgs = cloudImgRefs.current.filter(Boolean);

    const ecosystemViewport = document.querySelector(".ecosystem-viewport");
    const ecosystemWindow = document.querySelector(".ecosystem-window");
    const controlEls = document.querySelectorAll(
      ".nav-controls, .zoom-controls, .explore-floating-dock"
    );
    const hotspotLayer = document.querySelector(".hotspot-layer");

    // Travel range: total distance each cloud traverses
    const vw = window.innerWidth;
    const range = vw * 0.8;

    // ── 1. RIGHTWARD DRIFT (on wrapper divs) ──────────────────
    driftWraps.forEach((wrap, i) => {
      const cfg = CLOUD_LAYERS[i];
      if (!cfg) return;

      // Horizontal: constant-speed rightward drift, loops forever.
      const hTween = gsap.fromTo(
        wrap,
        { x: -range },
        {
          x: range,
          duration: cfg.speed,
          ease: "none",
          repeat: -1,
        }
      );
      hTween.progress(seededRandom(i));
      tweensRef.current.push(hTween);

      // Vertical sway: gentle sine bob
      const vTween = gsap.fromTo(
        wrap,
        { y: -cfg.vY },
        {
          y: cfg.vY,
          duration: 8 + (i % 6) * 2,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }
      );
      vTween.progress(seededRandom(i + 100));
      tweensRef.current.push(vTween);
    });

    // ── 2. IMMERSIVE SCROLL REVEAL ───────────────────────────
    // The intro section is FIXED in the viewport — ZERO vertical movement!
    // Clouds dissolve with ease-in opacity, and the telecom ecosystem
    // image zooms in from 0.94 to 1.00 for a true dive-in experience.
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: scrollSpacer,
        scroller: scrollEl,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          const p = self.progress;

          // Target .ecosystem-viewport (or window fallback)
          const targetEl = ecosystemViewport || ecosystemWindow;
          if (targetEl) {
            const blur = 14 * (1 - p);
            // ZOOM IN: scales from 0.94 up to 1.00 as you descend into the world
            const scale = 0.94 + 0.06 * p;
            targetEl.style.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : "none";
            targetEl.style.transform = `scale(${scale.toFixed(4)})`;
            targetEl.style.transformOrigin = "center center";
          }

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

          if (p >= 0.98 && !isCompleteRef.current) {
            isCompleteRef.current = true;
            if (targetEl) {
              targetEl.style.filter = "";
              targetEl.style.transform = "";
              targetEl.style.transformOrigin = "";
            }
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

    // Title: scales up slightly and dissolves (camera pushes through title)
    tl.to(
      title,
      {
        opacity: 0,
        scale: 1.08,
        ease: "power1.in",
        duration: 0.6,
      },
      0
    );

    if (scrollHint) {
      tl.to(scrollHint, { opacity: 0, ease: "power1.out", duration: 0.15 }, 0);
    }

    // Cloud dispersal: NO vertical movement!
    // Ease-in opacity reduction to 0: clouds start dissolving gently,
    // then accelerate into clear sky. Foreground fog clears first.
    cloudImgs.forEach((img, i) => {
      const cfg = CLOUD_LAYERS[i];
      if (!cfg) return;

      // Layer 3 (foreground) clears fastest, Layer 0 (mist) lingers longest
      const layerDurations = [1.0, 0.94, 0.88, 0.82];
      const duration = layerDurations[cfg.layer] ?? 0.9;

      tl.to(
        img,
        {
          opacity: 0,
          scale: 1.06, // subtle push-through scale
          ease: "power2.in",
          duration,
        },
        0
      );
    });

    return () => {
      tweensRef.current.forEach((tw) => tw.kill());
      tweensRef.current = [];
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, [onIntroComplete]);

  return (
    <div ref={scrollContainerRef} className="intro-scroll-container">
      {/* Fixed intro section — stays stationary in the viewport, NO vertical scroll */}
      <section ref={introRef} className="cloud-intro-section">
        <div ref={cloudContainerRef} className="cloud-layer-container">
          {CLOUD_LAYERS.map((c, idx) => {
            const wrapStyle = {
              top: c.top,
              width: c.w,
              opacity: c.opacity,
              left: 0, // horizontal position driven entirely by GSAP x
            };
            if (c.flip) wrapStyle.transform = "scaleX(-1)";

            const imgStyle = { width: "100%", height: "auto" };
            if (c.blur > 0) imgStyle.filter = `blur(${c.blur}px)`;

            return (
              <div
                key={idx}
                ref={(el) => setDriftRef(el, idx)}
                className={`cloud-drift-wrap cloud-depth-${c.layer}`}
                style={wrapStyle}
              >
                <img
                  ref={(el) => setImgRef(el, idx)}
                  src={c.src}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="cloud-element"
                  style={imgStyle}
                />
              </div>
            );
          })}
        </div>

        <div ref={titleRef} className="intro-title-container">
          <h1 className="intro-title">Telecom Ecosystem</h1>
        </div>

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

      {/* Scroll track spacer that provides the scroll distance */}
      <div ref={scrollSpacerRef} className="intro-scroll-spacer" />
    </div>
  );
}
