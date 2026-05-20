import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform float uRgbShift;
uniform float uChromatic;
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
  vec2 dir = normalize(vec2(1.0, 0.35));
  vec2 off = dir * uRgbShift;
  vec3 split = vec3(
    sampleLin(vUv + off).r,
    sampleLin(vUv).g,
    sampleLin(vUv - off).b
  );

  vec2 uvc = vUv - 0.5;
  float rl = length(uvc);
  vec2 rad = normalize(uvc + 0.00001) * uChromatic * rl * 2.5;
  vec3 ca = vec3(
    sampleLin(vUv + rad).r,
    sampleLin(vUv).g,
    sampleLin(vUv - rad).b
  );

  vec3 merged = (uRgbShift > 0.0001) ? split : baseLin;
  if (uChromatic > 0.0001) {
    merged = (uRgbShift > 0.0001) ? mix(split, ca, 0.65) : ca;
  }
  vec3 outLin = mix(baseLin, merged, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), t.a);
}
`;

export function createRgbShiftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uRgbShift: { value: 0 },
      uChromatic: { value: 0 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
