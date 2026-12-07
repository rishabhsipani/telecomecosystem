/**
 * WebGL Noise-Distorted Radial Colour Reveal Shader
 * - Uses a single original ecosystem texture.
 * - Renders grayscale outside the expanding contour and 100% original vivid
 *   colours inside the contour.
 * - Multi-frequency 2D Simplex noise distorts the expanding radial boundary
 *   from (0.5, 0.5) in aspect-corrected space.
 * - Subtle cyan, blue, violet, magenta, and warm orange spectral fringe is
 *   strictly confined to the narrow moving edge of light.
 */

export const boundaryVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const boundaryFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexture;
  uniform float uAspect;
  uniform float uRadius;
  uniform float uEdgeOpacity;
  uniform float uTime;

  // ── 2D Simplex Noise (Ashima / Ian McEwan) ────────────────────────
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
     -0.577350269189626,
      0.024390243902439
    );
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.55;
    val += amp * snoise(p);
    p = p * 2.04 + vec2(11.3, 7.1);
    amp *= 0.5;
    val += amp * snoise(p);
    p = p * 2.08 + vec2(3.7, 17.9);
    amp *= 0.5;
    val += amp * snoise(p);
    return val;
  }

  void main() {
    vec4 texel = texture2D(uTexture, vUv);
    vec3 colour = texel.rgb;

    // Luminance-accurate grayscale for unrevealed world
    float luma = dot(colour, vec3(0.299, 0.587, 0.114));
    vec3 gray = vec3(luma);

    // Aspect-corrected coordinates centred at exact image centre (0.5, 0.5)
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
    float dist = length(p);
    float angle = atan(p.y, p.x);

    // Multi-frequency animated Simplex noise distorting the expanding radial edge
    float nBroad  = fbm(p * 3.4 + vec2(uTime * 0.04, -uTime * 0.03));
    float nDetail = snoise(p * 8.5 - vec2(uTime * 0.06, uRadius * 1.4));
    float warpedDist = dist + nBroad * 0.095 + nDetail * 0.038;

    // Smooth feathered transition from grayscale (outside) to full colour (inside)
    float feather = 0.045;
    float revealMask = smoothstep(uRadius + feather, uRadius - feather, warpedDist);
    vec3 finalRgb = mix(gray, colour, revealMask);

    // Narrow, subtle spectral fringe strictly along the moving edge of light
    float fringeWidth = 0.036;
    float edgeDist = abs(warpedDist - uRadius);
    float edgeMask = smoothstep(fringeWidth, 0.0, edgeDist);
    edgeMask = pow(edgeMask, 1.75) * uEdgeOpacity;

    if (edgeMask > 0.001) {
      vec3 cCyan    = vec3(0.24, 0.86, 0.98);
      vec3 cBlue    = vec3(0.32, 0.56, 0.98);
      vec3 cViolet  = vec3(0.60, 0.42, 0.96);
      vec3 cMagenta = vec3(0.92, 0.40, 0.78);
      vec3 cOrange  = vec3(0.98, 0.64, 0.34);

      float flow = fract((angle / 6.2831853) + nBroad * 0.35 - uTime * 0.025);
      float seg = flow * 5.0;
      int idx = int(floor(seg));
      float t = smoothstep(0.0, 1.0, fract(seg));

      vec3 spectral = cCyan;
      if (idx == 0)      spectral = mix(cCyan, cBlue, t);
      else if (idx == 1) spectral = mix(cBlue, cViolet, t);
      else if (idx == 2) spectral = mix(cViolet, cMagenta, t);
      else if (idx == 3) spectral = mix(cMagenta, cOrange, t);
      else               spectral = mix(cOrange, cCyan, t);

      // Subtle luminous lift strictly on the boundary; zero tinting inside/outside
      finalRgb = mix(finalRgb, max(finalRgb, spectral), edgeMask * 0.65);
    }

    gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), texel.a);
  }
`;
