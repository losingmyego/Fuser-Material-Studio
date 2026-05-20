/**
 * Centralized layer compositing (Fuser-native shader blend).
 * Translates blend names from {@link RenderDescription} here only.
 * @see `rendering/compositing/FUSER_BLEND_SPEC.md` · `rendering/ARCHITECTURE_NOTES.md` §2
 */

export {
  BLEND_MODE_COMPOSITING_STATUS,
} from "@/rendering/compositing/blendModeRegistry";
export type { BlendCompositingStatus } from "@/rendering/compositing/blendModeRegistry";

export { FUSER_BLEND_SHADER } from "@/rendering/compositing/fuserBlendShaderConstants";
export type { FuserBlendShaderIndex } from "@/rendering/compositing/fuserBlendShaderConstants";
export { mapBlendModeToShaderUniform } from "@/rendering/compositing/mapBlendModeToShaderUniform";
export type { FuserBlendRouting } from "@/rendering/compositing/mapBlendModeToShaderUniform";
export { createFuserCompositeBlendShader } from "@/rendering/compositing/fuserCompositeBlendShader";
export { configureLayerRasterMaterial } from "@/rendering/compositing/configureLayerRasterMaterial";
