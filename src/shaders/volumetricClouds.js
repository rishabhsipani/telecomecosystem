import * as THREE from "three";

/**
 * Kept for backwards compatibility with existing imports;
 * cloud shaders now evaluate smooth highp analytical noise directly in GLSL
 * to eliminate 8-bit quantization banding and texture stretching.
 */
export function createCloudNoiseTexture(size = 64) {
  const data = new Uint8Array(size * size * 4);
  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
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
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uScroll;
  uniform float uOpacity;
  uniform vec2 uMouse;

  // Smooth quintic 3D value-gradient noise at full floating-point precision
  float hash31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);

    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);

    return mix(nxy0, nxy1, u.z);
  }

  const mat3 OCTAVE_ROT = mat3(
     0.80,  0.60,  0.00,
    -0.48,  0.64,  0.60,
     0.36, -0.48,  0.80
  );

  float fbmCloud(vec3 p) {
    float v = 0.0;
    float a = 0.54;
    v += a * noise3D(p);
    p = OCTAVE_ROT * p * 2.03 + vec3(17.1, 31.7, 11.3);
    a *= 0.5;
    v += a * noise3D(p);
    p = OCTAVE_ROT * p * 2.07 + vec3(9.2, 14.5, 23.8);
    a *= 0.5;
    v += a * noise3D(p);
    #if !IS_MOBILE
      p = OCTAVE_ROT * p * 2.05 + vec3(27.4, 5.1, 19.6);
      a *= 0.5;
      v += a * noise3D(p);
    #endif
    return v;
  }

  float phaseHG(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.05), 1.5));
  }

  float sampleCloudDensity(vec3 p, float depthNorm, vec2 ndc) {
    vec3 macroDrift = vec3(-uTime * 0.024, -uTime * 0.004,  uTime * 0.010);
    vec3 midDrift   = vec3(-uTime * 0.040,  uTime * 0.006, -uTime * 0.016);

    float parallax = mix(1.42, 0.58, depthNorm);

    // Responsive depth-layered 3D cursor parallax + gentle parting when cursor moves
    float mouseAmp = mix(0.55, 0.14, depthNorm);
    float mouseActive = smoothstep(0.0, 0.12, length(uMouse));
    vec2 toCursor = ndc - uMouse;
    float cursorDist = length(toCursor);
    vec2 localPart = (toCursor / max(cursorDist, 0.06)) * smoothstep(0.58, 0.0, cursorDist) * 0.14 * mouseActive * mix(1.0, 0.25, depthNorm);
    vec2 mouseShift = vec2(-uMouse.x, -uMouse.y * 0.65) * mouseAmp - localPart;

    // Smooth upward & outward dispersal as scroll progresses
    vec2 outwardDir = ndc / max(length(ndc), 0.28);
    vec3 scrollOffset = vec3(
      -outwardDir.x * uScroll * 1.15 * parallax + mouseShift.x,
      -uScroll * 1.35 * parallax - outwardDir.y * uScroll * 0.35 + mouseShift.y,
      -uScroll * 1.6
    );

    vec3 qBase = p * vec3(0.46, 0.54, 0.46) + macroDrift * parallax + scrollOffset;
    float baseShape = fbmCloud(qBase);
    float detailShape = noise3D(qBase * 2.15 + midDrift * parallax);

    float combined = baseShape * 0.78 + detailShape * 0.22;

    float depthProfile = mix(1.12, 0.80, depthNorm);
    float slabFade = smoothstep(0.0, 0.20, depthNorm) * (1.0 - smoothstep(0.75, 1.0, depthNorm));

    // Full-opacity dense white clouds initially, dispersing smoothly on scroll
    float threshold = mix(0.28, 0.86, pow(uScroll, 1.05));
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
    vec3 rayOrigin = vec3(0.0, 0.35, 0.0);
    vec3 rayDir = normalize(vec3(ndc.x * aspect * fov, ndc.y * fov - 0.14, -1.0));

    vec3 sunDir = normalize(vec3(-0.36, 0.85, 0.38));
    float cosTheta = dot(rayDir, sunDir);
    float scatterPhase = phaseHG(cosTheta, 0.46);

    #if IS_MOBILE
      const int STEPS = 14;
    #else
      const int STEPS = 22;
    #endif

    float tMin = 0.8;
    float tMax = 5.0;
    float stepSize = (tMax - tMin) / float(STEPS);

    // Smooth midpoint ray start (zero grain, zero banding with wide density ramp)
    float t = tMin + 0.5 * stepSize;

    vec3 accumLight = vec3(0.0);
    float transmittance = 1.0;

    // Luminous white highlights & subtle pale-blue shadows
    vec3 colLit    = vec3(1.00, 1.00, 1.00);
    vec3 colShadow = vec3(0.87, 0.92, 0.97);
    vec3 colHaze   = vec3(0.95, 0.98, 1.00);

    for (int i = 0; i < STEPS; i++) {
      if (transmittance < 0.04) break;

      float depthNorm = (t - tMin) / (tMax - tMin);
      vec3 pos = rayOrigin + rayDir * t;

      float density = sampleCloudDensity(pos, depthNorm, ndc);

      if (density > 0.003) {
        float shadowSample = noise3D((pos + sunDir * 0.32) * vec3(0.46, 0.54, 0.46) + vec3(-uTime * 0.024, -uTime * 0.004, uTime * 0.010));
        float lightTrans = exp(-shadowSample * 0.85);

        float powder = 1.0 - exp(-density * 2.4);
        float lighting = clamp(0.54 + lightTrans * 0.32 + powder * 0.14 + scatterPhase * 0.18, 0.54, 1.0);

        vec3 sampleColor = mix(colShadow, colLit, lighting);
        sampleColor = mix(sampleColor, colHaze, depthNorm * 0.24);

        float extinction = density * stepSize * 1.95;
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
