/**
 * Top-Edge Bright White Cloud Strip Shader (top 5-7% of viewport)
 * Renders soft, irregular, bright white clouds drifting left-to-right
 * with feathered bottom edges and 100% transparency outside cloud shapes.
 */

export const postCloudVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const postCloudFragmentShader = /* glsl */ `
  precision mediump float;

  varying vec2 vUv;

  uniform sampler2D uNoiseTex;
  uniform float uTime;
  uniform vec2 uResolution;

  vec4 sampleNoise3D(vec3 p) {
    float iz = floor(p.z);
    float fz = p.z - iz;
    fz = fz * fz * (3.0 - 2.0 * fz);
    vec2 uv0 = p.xy + iz * vec2(0.371, 0.713);
    vec2 uv1 = p.xy + (iz + 1.0) * vec2(0.371, 0.713);
    return mix(texture2D(uNoiseTex, uv0), texture2D(uNoiseTex, uv1), fz);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    // Aspect-correct coordinates across the narrow top strip
    vec2 p = vec2(vUv.x * aspect * 0.16, vUv.y * 0.42);

    // Slow, continuous left-to-right drift + subtle organic deformation
    vec3 q1 = vec3(p.x - uTime * 0.016, p.y, uTime * 0.012);
    vec3 q2 = vec3(p.x * 1.95 - uTime * 0.025, p.y * 1.85, -uTime * 0.016 + 3.7);

    vec4 n1 = sampleNoise3D(q1);
    vec4 n2 = sampleNoise3D(q2 + vec3(n1.a - 0.5) * 0.12);

    float shape = n1.r * 0.62 + n2.g * 0.38;
    shape -= (1.0 - n2.b) * 0.15;

    // Organic feathered bottom edge so there is never a rectangular cut
    float edgeWobble = (n1.a - 0.5) * 0.28 + (n2.a - 0.5) * 0.16;
    float bottomFeather = smoothstep(0.0, 0.68, vUv.y + edgeWobble);

    // Soft, irregular cloud puffs; completely transparent outside cloud shapes
    float density = smoothstep(0.46, 0.76, shape) * bottomFeather;

    if (density <= 0.002) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // Pure bright white with subtle very light grey internal variation
    float highlight = clamp(0.65 + (n1.r - n2.b) * 0.35 + vUv.y * 0.2, 0.0, 1.0);
    vec3 colWhite = vec3(1.00, 1.00, 1.00);
    vec3 colSoft  = vec3(0.95, 0.97, 0.99);
    vec3 finalColor = mix(colSoft, colWhite, highlight);

    float alpha = clamp(density * 0.92, 0.0, 0.92);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;
