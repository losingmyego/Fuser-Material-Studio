import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Lens-style diffusion: `out = mix(base, blurred, diffusion * mix)` in linear space.
 * @see `rendering/effects/PHASE_4F_OPTICAL_LIGHT.md`
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform sampler2D uBlurTex;
uniform float uDiffusion;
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
  vec4 pb = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
  vec4 pk = texture2D(uBlurTex, clamp(vUv, 0.001, 0.999));
  vec3 base = srgbToLinear(pb.rgb);
  vec3 blur = srgbToLinear(pk.rgb);
  float d = clamp(uDiffusion, 0.0, 1.0) * clamp(uMix, 0.0, 1.0);
  if (d < 1e-6) {
    gl_FragColor = pb;
    return;
  }
  vec3 outLin = mix(base, blur, d);
  gl_FragColor = vec4(linearToSrgb(clamp(outLin, 0.0, 1.0)), pb.a);
}
`;

export function createLensDiffusionCompositeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uBlurTex: { value: null },
      uDiffusion: { value: 0 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
