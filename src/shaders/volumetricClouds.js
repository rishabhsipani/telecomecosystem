import * as THREE from "three";

/**
 * Generates a seamless, tileable 2D RGBA noise texture (128x128)
 * tuned for dense, bright-white volumetric cumulus/stratocumulus clouds.
 */
export function createCloudNoiseTexture(size = 128) {
  const data = new Uint8Array(size * size * 4);

  const hash2 = (ix, iy, period) => {
    const px = ((ix % period) + period) % period;
    const py = ((iy % period) + period) % period;
    const n = Math.sin(px * 127.1 + py * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  const hash2Vec = (ix, iy, period) => {
    const px = ((ix % period) + period) % period;
    const py = ((iy % period) + period) % period;
    const rx = Math.sin(px * 127.1 + py * 311.7) * 43758.5453123;
    const ry = Math.sin(px * 269.5 + py * 183.3) * 43758.5453123;
    return [rx - Math.floor(rx), ry - Math.floor(ry)];
  };

  const valueNoisePeriodic = (x, y, period) => {
    const fx = x * period;
    const fy = y * period;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const ux = tx * tx * (3 - 2 * tx);
    const uy = ty * ty * (3 - 2 * ty);

    const a = hash2(ix, iy, period);
    const b = hash2(ix + 1, iy, period);
    const c = hash2(ix, iy + 1, period);
    const d = hash2(ix + 1, iy + 1, period);

    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };

  const worleyPeriodic = (x, y, period) => {
    const fx = x * period;
    const fy = y * period;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;

    let minDist = 1.0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [rx, ry] = hash2Vec(ix + dx, iy + dy, period);
        const px = dx + rx - tx;
        const py = dy + ry - ty;
        const d2 = px * px + py * py;
        if (d2 < minDist) minDist = d2;
      }
    }
    return Math.max(0, Math.min(1, 1.0 - Math.sqrt(minDist)));
  };

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      const p3 = valueNoisePeriodic(u, v, 3);
      const p6 = valueNoisePeriodic(u, v, 6);
      const p12 = valueNoisePeriodic(u, v, 12);
      const perlinFbm = p3 * 0.56 + p6 * 0.29 + p12 * 0.15;

      const w4 = worleyPeriodic(u, v, 4);
      const w8 = worleyPeriodic(u, v, 8);
      const w16 = worleyPeriodic(u, v, 16);
      const worleyFbm = w4 * 0.60 + w8 * 0.27 + w16 * 0.13;

      const sculpted = smoothstep(0.20, 0.75, perlinFbm * 0.52 + worleyFbm * 0.48);
      const fineWorley = w8 * 0.55 + w16 * 0.45;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(sculpted * 255);
      data[idx + 1] = Math.round(worleyFbm * 255);
      data[idx + 2] = Math.round(fineWorley * 255);
      data[idx + 3] = Math.round(perlinFbm * 255);
    }
  }

  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const cloudVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const cloudFragmentShader = /* glsl */ `
  precision mediump float;

  varying vec2 vUv;

  uniform sampler2D uNoiseTex;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uScroll;
  uniform float uOpacity;

  float ign(vec2 fragCoord) {
    vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
    return fract(magic.z * fract(dot(fragCoord, magic.xy)));
  }

  vec4 sampleNoise3D(vec3 p) {
    float iz = floor(p.z);
    float fz = p.z - iz;
    fz = fz * fz * (3.0 - 2.0 * fz);
    vec2 uv0 = p.xy + iz * vec2(0.371, 0.713);
    vec2 uv1 = p.xy + (iz + 1.0) * vec2(0.371, 0.713);
    return mix(texture2D(uNoiseTex, uv0), texture2D(uNoiseTex, uv1), fz);
  }

  float phaseHG(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.05), 1.5));
  }

  float sampleCloudDensity(vec3 p, float depthNorm, vec2 ndc) {
    // Slow organic drift across depth layers
    vec3 macroDrift = vec3(-uTime * 0.014, 0.0,  uTime * 0.005);
    vec3 midDrift   = vec3(-uTime * 0.022, 0.0, -uTime * 0.008);

    float parallax = mix(1.38, 0.62, depthNorm);

    // Scroll dispersal: push clouds upward & outward while reshaping
    vec2 outwardDir = ndc / max(length(ndc), 0.25);
    vec3 scrollOffset = vec3(
      -outwardDir.x * uScroll * 0.42 * parallax,
      -uScroll * 0.55 * parallax - outwardDir.y * uScroll * 0.12,
      -uScroll * 1.15
    );

    vec3 qBase = p * vec3(0.14, 0.16, 0.54) + macroDrift * parallax + scrollOffset;
    vec4 nBase = sampleNoise3D(qBase);

    vec3 qTurb = qBase * 1.75 + midDrift * parallax + vec3(nBase.a - 0.5) * 0.15;
    vec4 nDetail = sampleNoise3D(qTurb);

    float combined = nBase.r * 0.64 + nDetail.g * 0.36;
    combined -= (1.0 - nDetail.b) * 0.14;

    // Full-screen dense white cloud bank, dispersing upward & outward on scroll
    float depthProfile = mix(1.18, 0.84, depthNorm);
    float slabFade = smoothstep(0.0, 0.14, depthNorm) * (1.0 - smoothstep(0.80, 1.0, depthNorm));

    // Dense coverage initially (subtle silhouettes underneath), eroding naturally on scroll
    float threshold = mix(0.28, 0.88, pow(uScroll, 1.05));
    float density = smoothstep(threshold, threshold + 0.30, combined);

    return density * slabFade * depthProfile;
  }

  void main() {
    if (uOpacity <= 0.002) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec2 ndc = vUv * 2.0 - 1.0;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    float fov = 0.72;
    vec3 rayOrigin = vec3(0.0, 0.36, 0.0);
    vec3 rayDir = normalize(vec3(ndc.x * aspect * fov, ndc.y * fov - 0.14, -1.0));

    vec3 sunDir = normalize(vec3(-0.35, 0.85, 0.40));
    float cosTheta = dot(rayDir, sunDir);
    float scatterPhase = phaseHG(cosTheta, 0.45);

    #if IS_MOBILE
      const int STEPS = 11;
    #else
      const int STEPS = 18;
    #endif

    float tMin = 0.75;
    float tMax = 5.2;
    float stepSize = (tMax - tMin) / float(STEPS);

    float jitter = ign(gl_FragCoord.xy);
    float t = tMin + jitter * stepSize;

    vec3 accumLight = vec3(0.0);
    float transmittance = 1.0;

    // Bright-white volumetric palette with very soft, airy blue-white shadows
    vec3 colLit    = vec3(1.00, 1.00, 1.00);
    vec3 colShadow = vec3(0.92, 0.95, 0.98);
    vec3 colHaze   = vec3(0.98, 0.99, 1.00);

    for (int i = 0; i < STEPS; i++) {
      if (transmittance < 0.03) break;

      float depthNorm = (t - tMin) / (tMax - tMin);
      vec3 pos = rayOrigin + rayDir * t;

      float density = sampleCloudDensity(pos, depthNorm, ndc);

      if (density > 0.004) {
        vec3 sPos = (pos + sunDir * 0.28) * vec3(0.14, 0.16, 0.54) + vec3(-uTime * 0.014, 0.0, uTime * 0.005);
        float s1 = texture2D(uNoiseTex, sPos.xy + floor(sPos.z) * vec2(0.371, 0.713)).r;
        float lightTrans = exp(-s1 * 0.95);

        float powder = 1.0 - exp(-density * 2.8);
        float lighting = clamp(0.52 + lightTrans * 0.34 + powder * 0.14 + scatterPhase * 0.18, 0.52, 1.0);

        vec3 sampleColor = mix(colShadow, colLit, lighting);
        sampleColor = mix(sampleColor, colHaze, depthNorm * 0.22);

        float extinction = density * stepSize * 1.85;
        float stepAlpha = 1.0 - exp(-extinction);

        accumLight += transmittance * sampleColor * stepAlpha;
        transmittance *= (1.0 - stepAlpha);
      }

      t += stepSize;
    }

    float rawAlpha = 1.0 - transmittance;
    float finalAlpha = rawAlpha * uOpacity;
    vec3 finalColor = mix(colLit, accumLight / max(rawAlpha, 0.001), smoothstep(0.0, 0.08, rawAlpha));

    gl_FragColor = vec4(finalColor, clamp(finalAlpha, 0.0, 1.0));
  }
`;
