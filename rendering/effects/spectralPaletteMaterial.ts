import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Luma-modulated hue / chroma warp for “synthetic” color (Fuser-native; not ACES / display-pipeline parity).
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform float uSpectralMix;
uniform float uLumaHue;
uniform float uChroma;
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

vec3 rgb2yiq(vec3 c) {
  return mat3(
    0.299, 0.587, 0.114,
    0.596, -0.274, -0.322,
    0.211, -0.523, 0.312
  ) * c;
}

vec3 yiq2rgb(vec3 yiq) {
  return mat3(
    1.0, 0.956, 0.621,
    1.0, -0.272, -0.647,
    1.0, -1.105, 1.702
  ) * yiq;
}

vec3 hueRotateYiq(vec3 linRgb, float rad) {
  vec3 yiq = rgb2yiq(linRgb);
  float co = cos(rad);
  float si = sin(rad);
  float i = yiq.y * co - yiq.z * si;
  float q = yiq.y * si + yiq.z * co;
  return yiq2rgb(vec3(yiq.x, i, q));
}

void main() {
  vec4 px = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
  float w = clamp(uSpectralMix, 0.0, 1.0) * clamp(uMix, 0.0, 1.0);
  if (w < 1e-6) {
    gl_FragColor = px;
    return;
  }
  vec3 lin = srgbToLinear(px.rgb);
  float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
  float angle = uLumaHue * (lum - 0.5) * 6.2831853;
  vec3 spun = hueRotateYiq(lin, angle);
  vec3 yiq2 = rgb2yiq(spun);
  float chromaBoost = 1.0 + clamp(uChroma, 0.0, 2.0);
  yiq2.yz *= chromaBoost;
  vec3 boosted = yiq2rgb(yiq2);
  boosted = clamp(boosted, 0.0, 1.0);
  vec3 outLin = mix(lin, boosted, w);
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), px.a);
}
`;

export function createSpectralPaletteMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uSpectralMix: { value: 0 },
      uLumaHue: { value: 0 },
      uChroma: { value: 0 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
