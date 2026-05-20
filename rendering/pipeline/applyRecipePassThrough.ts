import type { Texture } from "three";

import type { RenderLayerItem } from "@/schemas/render-description";

/**
 * Legacy no-op: per-layer and global recipe stacks run in `MaterialLabRenderer` via
 * `runRecipeEffectStack` (after each layer raster, and after full compositing for global).
 * Kept as a stable import surface for tests or future call sites.
 *
 * @see `rendering/ARCHITECTURE_NOTES.md` § Effect stack execution
 */
export function applyRecipePassThrough(
  _layer: RenderLayerItem,
  texture: Texture,
): Texture {
  return texture;
}
