import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uLogicalSize;
uniform vec2 uDirection;
uniform float uRadiusPx;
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
  vec3 origLin = sampleLin(vUv);
  vec2 logicalTexel = vec2(1.0 / max(uLogicalSize.x, 1.0), 1.0 / max(uLogicalSize.y, 1.0));
  vec2 off = logicalTexel * uDirection * max(uRadiusPx, 0.5);
  vec3 acc = sampleLin(vUv) * 0.4;
  acc += sampleLin(vUv - off * 2.0) * 0.1;
  acc += sampleLin(vUv - off) * 0.2;
  acc += sampleLin(vUv + off) * 0.2;
  acc += sampleLin(vUv + off * 2.0) * 0.1;
  vec3 outLin = mix(origLin, acc, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), texture2D(uTexture, vUv).a);
}
`;

export function createSeparableBlurMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uLogicalSize: { value: new THREE.Vector2(1, 1) },
      uDirection: { value: new THREE.Vector2(1, 0) },
      uRadiusPx: { value: 1 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
