import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// Unsharp taps: ±tx where tx = 1/uLogicalSize — one logical pixel in UV space (not framebuffer pixels).
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform float uProceduralSeed;
uniform float uAmount;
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

vec3 sampleLin(vec2 uv) {
  return srgbToLinear(texture2D(uTexture, clamp(uv, 0.001, 0.999)).rgb);
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = srgbToLinear(t.rgb);
  vec2 tx = vec2(1.0 / max(uLogicalSize.x, 1.0), 1.0 / max(uLogicalSize.y, 1.0));
  vec3 blur = (
    sampleLin(vUv) * 4.0 +
    sampleLin(vUv + vec2(tx.x, 0.0)) +
    sampleLin(vUv - vec2(tx.x, 0.0)) +
    sampleLin(vUv + vec2(0.0, tx.y)) +
    sampleLin(vUv - vec2(0.0, tx.y))
  ) / 8.0;
  vec3 hi = baseLin + uAmount * (baseLin - blur);
  vec3 outLin = mix(baseLin, clamp(hi, 0.0, 1.0), clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(outLin), t.a);
}
`;

export function createUnsharpSharpenMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uAmount: { value: 0.3 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
