import * as THREE from "three";

import type { RenderDescription } from "@/schemas/render-description";

/**
 * Logical canvas + deterministic seed for Phase 4B.5 / 4C procedural uniforms
 * (`RenderDescription.canvas.width` / `height`), not render-target pixel dimensions, CSS layout, or DPR alone.
 * @see `rendering/effects/PROCEDURAL_SCALE_MODEL.md` · `rendering/ARCHITECTURE_NOTES.md` §7–8
 */
export type ProceduralSpatialContext = {
  logicalWidth: number;
  logicalHeight: number;
  /** [0,1) — stable for a given scene graph + canvas size; decorrelates hashes between documents. */
  proceduralSeed: number;
};

function fnv1a32(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic seed from layout + canvas logical size (independent of devicePixelRatio).
 */
export function proceduralSeedFromRenderDescription(
  desc: RenderDescription,
): number {
  const layerIds = [...desc.layers]
    .sort((a, b) => a.order - b.order)
    .map((l) => l.id)
    .join("\0");
  const globalId = desc.global?.layerId ?? "";
  const raw = `${desc.canvas.width}\0${desc.canvas.height}\0${layerIds}\0${globalId}`;
  const h = fnv1a32(raw);
  return (h % 16777216) / 16777216;
}

export function createProceduralSpatialContext(
  desc: RenderDescription,
): ProceduralSpatialContext {
  const lw = Math.max(1, Math.floor(desc.canvas.width));
  const lh = Math.max(1, Math.floor(desc.canvas.height));
  return {
    logicalWidth: lw,
    logicalHeight: lh,
    proceduralSeed: proceduralSeedFromRenderDescription(desc),
  };
}

/**
 * Sets `uLogicalSize` / `uProceduralSeed` when the material defines them (Phase 4B–4C fullscreen passes).
 */
export function applyProceduralSpatialUniforms(
  material: THREE.ShaderMaterial,
  ctx: ProceduralSpatialContext,
): void {
  const u = material.uniforms as Record<string, unknown>;
  const lw = Math.max(1, ctx.logicalWidth);
  const lh = Math.max(1, ctx.logicalHeight);
  if (u.uLogicalSize && typeof u.uLogicalSize === "object" && "value" in u.uLogicalSize) {
    (u.uLogicalSize as { value: THREE.Vector2 }).value.set(lw, lh);
  }
  if (u.uProceduralSeed && typeof u.uProceduralSeed === "object" && "value" in u.uProceduralSeed) {
    (u.uProceduralSeed as { value: number }).value = ctx.proceduralSeed;
  }
}
