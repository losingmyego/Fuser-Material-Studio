import * as THREE from "three";

import { TONAL_EFFECT_VERTEX_SHADER } from "@/rendering/effects/tonal/tonalVertexShader";

/**
 * Additive recomposite: `out = base + bloom * intensity`, then global `uMix` vs base.
 * Incoming textures are sRGB-encoded byte textures; sample/decode in linear for the add.
 * @see `rendering/effects/PHASE_4F_OPTICAL_LIGHT.md`
 */
const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform sampler2D uBloomTex;
uniform float uBloomIntensity;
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
  if (!(uBloomIntensity > 1e-6 && uMix > 1e-6)) {
    gl_FragColor = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
    return;
  }
  vec4 pb = texture2D(uTexture, clamp(vUv, 0.001, 0.999));
  vec4 pk = texture2D(uBloomTex, clamp(vUv, 0.001, 0.999));
  vec3 base = srgbToLinear(pb.rgb);
  vec3 bloom = srgbToLinear(pk.rgb);
  vec3 add = base + bloom * uBloomIntensity;
  add = clamp(add, 0.0, 1.0);
  vec3 outLin = mix(base, add, clamp(uMix, 0.0, 1.0));
  gl_FragColor = vec4(linearToSrgb(outLin), pb.a);
}
`;

export function createBloomCompositeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uBloomTex: { value: null },
      uBloomIntensity: { value: 1 },
      uMix: { value: 1 },
    },
    vertexShader: TONAL_EFFECT_VERTEX_SHADER,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}
