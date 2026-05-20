import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// Bayer: floor(posL) indexes logical pixels; uLogicalSize from ProceduralSpatialContext (not RT/CSS/DPR).
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uStrength;
uniform float uLevels;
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

/** 4×4 Bayer matrix, normalized 0…1 (float path for WebGL1) */
float bayer16(vec2 ip) {
  float x = mod(ip.x, 4.0);
  float y = mod(ip.y, 4.0);
  if (y < 0.5) {
    if (x < 0.5) return 0.0 / 16.0;
    if (x < 1.5) return 8.0 / 16.0;
    if (x < 2.5) return 2.0 / 16.0;
    return 10.0 / 16.0;
  }
  if (y < 1.5) {
    if (x < 0.5) return 12.0 / 16.0;
    if (x < 1.5) return 4.0 / 16.0;
    if (x < 2.5) return 14.0 / 16.0;
    return 6.0 / 16.0;
  }
  if (y < 2.5) {
    if (x < 0.5) return 3.0 / 16.0;
    if (x < 1.5) return 11.0 / 16.0;
    if (x < 2.5) return 1.0 / 16.0;
    return 9.0 / 16.0;
  }
  if (x < 0.5) return 15.0 / 16.0;
  if (x < 1.5) return 7.0 / 16.0;
  if (x < 2.5) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  vec2 posL = vUv * uLogicalSize + vec2(uProceduralSeed * 0.001, uProceduralSeed * -0.001);
  float lv = max(2.0, uLevels);
  float thr = (bayer16(floor(posL)) - 0.5) * uStrength * 0.85;
  vec3 q;
  q.r = (floor(baseLin.r * (lv - 1.0) + 0.5 + thr)) / (lv - 1.0);
  q.g = (floor(baseLin.g * (lv - 1.0) + 0.5 + thr)) / (lv - 1.0);
  q.b = (floor(baseLin.b * (lv - 1.0) + 0.5 + thr)) / (lv - 1.0);
  q = clamp(q, 0.0, 1.0);
  vec3 outLin = mix(baseLin, q, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createOrderedDitherMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uStrength: { value: 0.5 },
      uLevels: { value: 24 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
