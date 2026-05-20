/** Single full-screen pass: Fuser-native sRGB↔linear, ordered tonal ops (Phase 4A). */
export const TONAL_EFFECT_FRAGMENT_SHADER = `
precision highp float;

uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uContrast;
uniform float uSaturation;
uniform float uBrightness;
uniform float uExposure;
uniform float uBlackLift;
uniform float uGrayscale;
uniform float uFilmGrain;
uniform float uFilmGrainScale;
uniform float uThresholdCenter;
uniform float uThresholdMix;
uniform float uWhiteCompression;
uniform float uWhiteClip;
uniform float uHighlightCompression;
uniform float uBlackCrush;
uniform float uXeroShadowCrush;
uniform float uXeroMidtoneCrush;
uniform float uXeroHighlightPreserve;
uniform float uXeroThresholdMix;
uniform float uXeroThresholdFeather;
uniform float uXeroThresholdCenter;
uniform float uTonerSaturation;
uniform float uMix;

varying vec2 vUv;

vec3 srgbToLinear(vec3 c) {
  vec3 low = c / 12.92;
  vec3 high = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(low, high, step(vec3(0.04045), c));
}

vec3 linearToSrgb(vec3 c) {
  vec3 low = c * 12.92;
  vec3 high = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), c));
}

float lumaLinear(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  vec4 texel = texture2D(uTexture, vUv);
  vec3 baseSrgb = texel.rgb;
  vec3 origLin = srgbToLinear(baseSrgb);
  vec3 c = origLin;

  c = (c - 0.5) * uContrast + 0.5;
  c = c * pow(2.0, uExposure);
  c = c + uBrightness;
  c = c + uBlackLift * (1.0 - c);

  float lum0 = lumaLinear(c);
  c = c * (1.0 - uBlackCrush * (1.0 - lum0));

  float Lsat = lumaLinear(c);
  c = mix(vec3(Lsat), c, uSaturation);

  float Lgray = lumaLinear(c);
  c = mix(c, vec3(Lgray), uGrayscale);

  float lum = lumaLinear(c);
  c = mix(c, c * (1.0 - uWhiteCompression * 0.85), smoothstep(0.45, 1.0, lum));

  c = min(c, vec3(1.0 - uWhiteClip * 0.25));

  float Lh = lumaLinear(c);
  c = mix(c, c * (1.0 - uHighlightCompression * 0.6), smoothstep(0.55, 1.0, Lh));

  if (uThresholdMix > 0.001) {
    float t = uThresholdCenter;
    float soft = 0.1;
    float L2 = lumaLinear(c);
    float m = smoothstep(t - soft, t + soft, L2);
    vec3 th = mix(vec3(0.0), vec3(1.0), m);
    c = mix(c, th, uThresholdMix);
  }

  if (uXeroMidtoneCrush > 0.001 || uXeroShadowCrush > 0.001 || uXeroThresholdMix > 0.001 || uXeroHighlightPreserve > 0.001 || uTonerSaturation < 0.999) {
    float Lc = lumaLinear(c);
    float midMask = smoothstep(0.12, 0.32, Lc) * (1.0 - smoothstep(0.68, 0.96, Lc));
    float g = Lc;
    c = mix(c, vec3(g), midMask * clamp(uXeroMidtoneCrush, 0.0, 1.0));
    Lc = lumaLinear(c);
    c *= (1.0 - clamp(uXeroShadowCrush, 0.0, 1.0) * (1.0 - Lc));
    if (uXeroThresholdMix > 0.001) {
      float softX = 0.02 + clamp(uXeroThresholdFeather, 0.0, 1.0) * 0.22;
      float tX = clamp(uXeroThresholdCenter, 0.02, 0.98);
      Lc = lumaLinear(c);
      float mX = smoothstep(tX - softX, tX + softX, Lc);
      vec3 thX = mix(vec3(0.0), vec3(1.0), mX);
      c = mix(c, thX, clamp(uXeroThresholdMix, 0.0, 1.0));
    }
    float Lo = lumaLinear(origLin);
    float hp = smoothstep(0.42, 0.98, Lo);
    c = mix(c, origLin, clamp(uXeroHighlightPreserve, 0.0, 1.0) * hp);
    float Lt = lumaLinear(c);
    c = mix(vec3(Lt), c, clamp(uTonerSaturation, 0.0, 1.0));
  }

  if (uFilmGrain > 0.001) {
    vec2 posL = vUv * uLogicalSize;
    float minL = max(min(uLogicalSize.x, uLogicalSize.y), 1.0);
    vec2 grainCoord = posL * uFilmGrainScale * 650.0 / minL;
    vec2 gSeed = vec2(uProceduralSeed * 47.0, uProceduralSeed * 83.0);
    float h = fract(sin(dot(grainCoord + gSeed, vec2(12.9898, 78.233))) * 43758.5453);
    c += (h - 0.5) * uFilmGrain * 0.42;
    c = clamp(c, 0.0, 1.0);
  }

  vec3 outLin = clamp(c, 0.0, 1.0);
  vec3 finalLin = mix(origLin, outLin, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(finalLin), texel.a);
}
`;
