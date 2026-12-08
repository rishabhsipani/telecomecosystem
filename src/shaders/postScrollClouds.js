/**
 * Post-Scroll Top-Edge White Volumetric Cloud Shader
 * Uses highp analytical 3D quintic noise for silky-smooth, pixelation-free
 * white clouds drifting across the top 10% of the screen.
 */

export const postCloudVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const postCloudFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;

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
    return v;
  }

  float phaseHG(float cosTheta, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * 3.14159265 * pow(max(1.0 + g2 - 2.0 * g * cosTheta, 0.05), 1.5));
  }

  float sampleCloudDensity(vec3 p, float depthNorm, vec2 ndc) {
    vec3 macroDrift = vec3(-uTime * 0.075, -uTime * 0.008,  uTime * 0.025);
    vec3 midDrift   = vec3(-uTime * 0.120,  uTime * 0.012, -uTime * 0.036);

    float parallax = mix(1.40, 0.58, depthNorm);

    // Responsive cursor-driven 3D parallax across depth layers
    float mouseAmp = mix(0.45, 0.12, depthNorm);
    vec3 mouseOffset = vec3(
      -uMouse.x * mouseAmp,
      -uMouse.y * mouseAmp * 0.55,
      0.0
    );

    vec3 qBase = p * vec3(0.46, 0.54, 0.46) + macroDrift * parallax + mouseOffset;
    float baseShape = fbmCloud(qBase);
    float detailShape = noise3D(qBase * 2.15 + midDrift * parallax);

    float combined = baseShape * 0.78 + detailShape * 0.22;

    // Soft feathered boundary around top 10% of screen
    float cornerDip = 0.025 * pow(abs(ndc.x), 1.45);
    float asymFlow = 0.016 * sin(ndc.x * 2.4 + 0.5) + (baseShape - 0.5) * 0.06;
    float lowerBound = 0.905 - cornerDip + asymFlow;
    float skylineMask = smoothstep(lowerBound - 0.065, lowerBound + 0.085, vUv.y);

    float depthProfile = mix(1.08, 0.76, depthNorm);
    float slabFade = smoothstep(0.0, 0.18, depthNorm) * (1.0 - smoothstep(0.76, 1.0, depthNorm));

    float density = smoothstep(0.42, 0.76, combined) * skylineMask;
    return density * slabFade * depthProfile;
  }

  void main() {
    if (vUv.y < 0.80) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec2 ndc = vUv * 2.0 - 1.0;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    float fov = 0.72;
    vec3 rayOrigin = vec3(0.0, 0.36, 0.0);
    vec3 rayDir = normalize(vec3(ndc.x * aspect * fov, ndc.y * fov - 0.14, -1.0));

    vec3 sunDir = normalize(vec3(-0.36, 0.85, 0.38));
    float cosTheta = dot(rayDir, sunDir);
    float scatterPhase = phaseHG(cosTheta, 0.48);

    #if IS_MOBILE
      const int STEPS = 12;
    #else
      const int STEPS = 18;
    #endif

    float tMin = 0.8;
    float tMax = 5.0;
    float stepSize = (tMax - tMin) / float(STEPS);
    float t = tMin + 0.5 * stepSize;

    vec3 accumLight = vec3(0.0);
    float transmittance = 1.0;

    vec3 colLit    = vec3(1.00, 1.00, 1.00);
    vec3 colShadow = vec3(0.92, 0.95, 0.99);
    vec3 colHaze   = vec3(0.98, 0.99, 1.00);

    for (int i = 0; i < STEPS; i++) {
      if (transmittance < 0.05) break;

      float depthNorm = (t - tMin) / (tMax - tMin);
      vec3 pos = rayOrigin + rayDir * t;

      float density = sampleCloudDensity(pos, depthNorm, ndc);

      if (density > 0.003) {
        float shadowSample = noise3D((pos + sunDir * 0.28) * vec3(0.46, 0.54, 0.46) + vec3(-uTime * 0.075, -uTime * 0.008, uTime * 0.025));
        float lightTrans = exp(-shadowSample * 0.65);

        float powder = 1.0 - exp(-density * 2.5);
        float lighting = clamp(0.72 + lightTrans * 0.20 + powder * 0.08 + scatterPhase * 0.12, 0.72, 1.0);

        vec3 sampleColor = mix(colShadow, colLit, lighting);
        sampleColor = mix(sampleColor, colHaze, depthNorm * 0.22);

        float extinction = density * stepSize * 1.55;
        float stepAlpha = 1.0 - exp(-extinction);

        accumLight += transmittance * sampleColor * stepAlpha;
        transmittance *= (1.0 - stepAlpha);
      }

      t += stepSize;
    }

    float rawAlpha = 1.0 - transmittance;
    float finalAlpha = min(rawAlpha * 0.90, 0.88);
    vec3 finalColor = mix(colLit, accumLight / max(rawAlpha, 0.001), smoothstep(0.0, 0.08, rawAlpha));

    gl_FragColor = vec4(finalColor, clamp(finalAlpha, 0.0, 1.0));
  }
`;
