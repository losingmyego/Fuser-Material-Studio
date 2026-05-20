import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uColorLevels;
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

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  float lv = max(2.0, uColorLevels);
  vec3 q = floor(baseLin * (lv - 1.0) + 0.5) / (lv - 1.0);
  vec3 outLin = mix(baseLin, q, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createQuantizeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uColorLevels: { value: 16 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
