import * as THREE from "three";

/**
 * Layer draw pass: only rasterizes premultiplied-straight source colors into {@code layerRt}.
 * Blend mode execution is exclusively in {@link createFuserCompositeBlendShader}.
 */
export function configureLayerRasterMaterial(
  material: THREE.MeshBasicMaterial,
): void {
  material.blending = THREE.NormalBlending;
  material.depthTest = false;
  material.depthWrite = false;
}
