import { FUSER_BLEND_SHADER } from "@/rendering/compositing/fuserBlendShaderConstants";

export function createFuserCompositeBlendShader(): {
  vertexShader: string;
  fragmentShader: string;
} {
  const fragmentShader = `
precision highp float;

uniform sampler2D uAccumulator;
uniform sampler2D uLayer;
uniform int uBlendMode;

varying vec2 vUv;

const float EPS = 1e-5;

const int MODE_NORMAL = ${FUSER_BLEND_SHADER.normal};
const int MODE_MULTIPLY = ${FUSER_BLEND_SHADER.multiply};
const int MODE_SCREEN = ${FUSER_BLEND_SHADER.screen};
const int MODE_OVERLAY = ${FUSER_BLEND_SHADER.overlay};
const int MODE_SOFT_LIGHT = ${FUSER_BLEND_SHADER.softLight};
const int MODE_HARD_LIGHT = ${FUSER_BLEND_SHADER.hardLight};
const int MODE_LIGHTEN = ${FUSER_BLEND_SHADER.lighten};
const int MODE_DARKEN = ${FUSER_BLEND_SHADER.darken};
const int MODE_DIFFERENCE = ${FUSER_BLEND_SHADER.difference};
const int MODE_EXCLUSION = ${FUSER_BLEND_SHADER.exclusion};
const int MODE_COLOR_DODGE = ${FUSER_BLEND_SHADER.colorDodge};
const int MODE_COLOR_BURN = ${FUSER_BLEND_SHADER.colorBurn};
const int MODE_ADD = ${FUSER_BLEND_SHADER.add};
const int MODE_UNSUPPORTED = ${FUSER_BLEND_SHADER.unsupported};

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

vec3 blendMultiply(vec3 Cb, vec3 Cs) {
  return Cb * Cs;
}

vec3 blendScreen(vec3 Cb, vec3 Cs) {
  return 1.0 - (1.0 - Cb) * (1.0 - Cs);
}

vec3 blendOverlay(vec3 Cb, vec3 Cs) {
  return mix(
    2.0 * Cb * Cs,
    1.0 - 2.0 * (1.0 - Cb) * (1.0 - Cs),
    step(vec3(0.5), Cb)
  );
}

vec3 blendHardLight(vec3 Cb, vec3 Cs) {
  return mix(
    2.0 * Cb * Cs,
    1.0 - 2.0 * (1.0 - Cb) * (1.0 - Cs),
    step(vec3(0.5), Cs)
  );
}

vec3 D(vec3 Cb) {
  return mix(
    ((16.0 * Cb - 12.0) * Cb + 4.0) * Cb,
    pow(Cb, vec3(0.5)),
    step(vec3(0.25), Cb)
  );
}

vec3 blendSoftLight(vec3 Cb, vec3 Cs) {
  return mix(
    Cb - (1.0 - 2.0 * Cs) * Cb * (1.0 - Cb),
    Cb + (2.0 * Cs - 1.0) * (D(Cb) - Cb),
    step(vec3(0.5), Cs)
  );
}

vec3 blendLighten(vec3 Cb, vec3 Cs) {
  return max(Cb, Cs);
}

vec3 blendDarken(vec3 Cb, vec3 Cs) {
  return min(Cb, Cs);
}

vec3 blendDifference(vec3 Cb, vec3 Cs) {
  return abs(Cb - Cs);
}

vec3 blendExclusion(vec3 Cb, vec3 Cs) {
  return Cb + Cs - 2.0 * Cb * Cs;
}

vec3 blendColorDodge(vec3 Cb, vec3 Cs) {
  return vec3(
    Cs.r >= 1.0 - EPS ? 1.0 : min(1.0, Cb.r / max(1.0 - Cs.r, EPS)),
    Cs.g >= 1.0 - EPS ? 1.0 : min(1.0, Cb.g / max(1.0 - Cs.g, EPS)),
    Cs.b >= 1.0 - EPS ? 1.0 : min(1.0, Cb.b / max(1.0 - Cs.b, EPS))
  );
}

vec3 blendColorBurn(vec3 Cb, vec3 Cs) {
  return vec3(
    Cs.r <= EPS ? 0.0 : 1.0 - min(1.0, (1.0 - Cb.r) / max(Cs.r, EPS)),
    Cs.g <= EPS ? 0.0 : 1.0 - min(1.0, (1.0 - Cb.g) / max(Cs.g, EPS)),
    Cs.b <= EPS ? 0.0 : 1.0 - min(1.0, (1.0 - Cb.b) / max(Cs.b, EPS))
  );
}

vec3 blendAdd(vec3 Cb, vec3 Cs) {
  return min(Cb + Cs, 1.0);
}

vec3 fuserBlendRgb(int mode, vec3 Cb, vec3 Cs) {
  if (mode == MODE_NORMAL) return Cs;
  if (mode == MODE_MULTIPLY) return blendMultiply(Cb, Cs);
  if (mode == MODE_SCREEN) return blendScreen(Cb, Cs);
  if (mode == MODE_OVERLAY) return blendOverlay(Cb, Cs);
  if (mode == MODE_SOFT_LIGHT) return blendSoftLight(Cb, Cs);
  if (mode == MODE_HARD_LIGHT) return blendHardLight(Cb, Cs);
  if (mode == MODE_LIGHTEN) return blendLighten(Cb, Cs);
  if (mode == MODE_DARKEN) return blendDarken(Cb, Cs);
  if (mode == MODE_DIFFERENCE) return blendDifference(Cb, Cs);
  if (mode == MODE_EXCLUSION) return blendExclusion(Cb, Cs);
  if (mode == MODE_COLOR_DODGE) return blendColorDodge(Cb, Cs);
  if (mode == MODE_COLOR_BURN) return blendColorBurn(Cb, Cs);
  if (mode == MODE_ADD) return blendAdd(Cb, Cs);
  return Cs;
}

void main() {
  vec4 acc = texture2D(uAccumulator, vUv);
  vec4 lay = texture2D(uLayer, vUv);
  int mode = uBlendMode;

  if (lay.a <= EPS) {
    gl_FragColor = acc;
    return;
  }

  vec3 Cb = srgbToLinear(acc.rgb);
  vec3 Cs = srgbToLinear(lay.rgb);

  if (acc.a <= EPS) {
    vec3 outRgb = linearToSrgb(Cs);
    gl_FragColor = vec4(outRgb, lay.a);
    return;
  }

  if (mode == MODE_UNSUPPORTED) {
    vec3 warn = vec3(1.0, 0.0, 1.0);
    float stripe = fract((vUv.x + vUv.y) * 30.0);
    vec3 pat = mix(warn, vec3(0.0, 1.0, 1.0), step(0.5, stripe));
    vec3 Cout = mix(Cb, pat, lay.a);
    float outA = acc.a + lay.a * (1.0 - acc.a);
    gl_FragColor = vec4(linearToSrgb(Cout), outA);
    return;
  }

  vec3 B = fuserBlendRgb(mode, Cb, Cs);
  if (mode == MODE_NORMAL) {
    vec3 Cout = mix(Cb, Cs, lay.a);
    float outA = acc.a + lay.a * (1.0 - acc.a);
    gl_FragColor = vec4(linearToSrgb(Cout), outA);
    return;
  }

  vec3 Cout = mix(Cb, B, lay.a);
  float outA = acc.a + lay.a * (1.0 - acc.a);
  gl_FragColor = vec4(linearToSrgb(Cout), outA);
}
`;

  const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

  return { vertexShader, fragmentShader };
}
