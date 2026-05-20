import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
// Edge detect + jitter: tx = 1/uLogicalSize; hash on floor(posL) in logical pixels (ProceduralSpatialContext).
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

vec2 hash22(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

void main() {
  vec4 t = texture2D(uTexture, vUv);
  vec3 baseLin = sampleLin(vUv);
  vec2 tx = vec2(1.0 / max(uLogicalSize.x, 1.0), 1.0 / max(uLogicalSize.y, 1.0));
  float gx = length(sampleLin(vUv + vec2(tx.x, 0.0)) - sampleLin(vUv - vec2(tx.x, 0.0)));
  float gy = length(sampleLin(vUv + vec2(0.0, tx.y)) - sampleLin(vUv - vec2(0.0, tx.y)));
  float edge = smoothstep(0.02, 0.28, gx + gy);
  vec2 posL = vUv * uLogicalSize;
  vec2 jit = (hash22(floor(posL) + uProceduralSeed * 17.0) - 0.5) * edge * uAmount * 1.2;
  vec2 suv = clamp(vUv + jit * tx * 6.0, 0.002, 0.998);
  vec3 warped = sampleLin(suv);
  vec3 outLin = mix(baseLin, warped, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createEdgeInstabilityMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uProceduralSeed: { value: 0 },
      uAmount: { value: 0.2 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
