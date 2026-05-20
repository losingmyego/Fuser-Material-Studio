import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uGrainAmount;
uniform float uGrainScale;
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

float hash12(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  vec2 posL = vUv * uLogicalSize;
  float minL = max(min(uLogicalSize.x, uLogicalSize.y), 1.0);
  vec2 guv = posL * uGrainScale * 900.0 / minL;
  vec2 gSeed = vec2(uProceduralSeed * 19.0, uProceduralSeed * 23.0);
  float n = hash12(floor(guv + gSeed)) + hash12(floor(guv + gSeed + 17.0)) * 0.5;
  n = n - 0.75;
  vec3 noised = baseLin + n * uGrainAmount * 0.45;
  noised = clamp(noised, 0.0, 1.0);
  vec3 outLin = mix(baseLin, noised, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(outLin), t.a);
}
`;

export function createGrainNoiseMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uGrainAmount: { value: 0 },
      uGrainScale: { value: 1 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
