import type { MaterialLabState } from "@/schemas/app-state";
import type { AppliedRecipe } from "@/schemas/layer";
import type { EffectInstance } from "@/schemas/recipe";
import {
  type RenderAppliedRecipe,
  type RenderDescription,
  type RenderGlobalPass,
  type RenderLayerItem,
  RENDER_DESCRIPTION_SCHEMA_VERSION,
  type RenderEffectInstance,
  type RenderSource,
} from "@/schemas/render-description";

function mapEffectInstance(e: EffectInstance): RenderEffectInstance {
  return {
    id: e.id,
    type: e.type,
    label: e.label,
    enabled: e.enabled,
    params: { ...e.params },
  };
}

function mapAppliedRecipe(
  recipe: AppliedRecipe | null,
): RenderAppliedRecipe | null {
  if (!recipe) return null;
  return {
    sourceRecipeId: recipe.sourceRecipeId,
    sourceRecipeName: recipe.sourceRecipeName,
    styleId: recipe.styleId,
    styleName: recipe.styleName,
    params: { ...recipe.params },
    effectStack: recipe.effectStack.map(mapEffectInstance),
  };
}

/** Pure snapshot from app state to the serializable renderer input. @see `rendering/ARCHITECTURE_NOTES.md` */
export function deriveRenderDescription(
  state: MaterialLabState,
): RenderDescription {
  const sources: Record<string, RenderSource> = {};
  const layersOut: RenderLayerItem[] = [];
  let global: RenderGlobalPass | null = null;

  const sorted = [...state.layers].sort((a, b) => a.order - b.order);

  for (const layer of sorted) {
    if (layer.type === "global") {
      global = {
        layerId: layer.id,
        name: layer.name,
        visible: layer.visible,
        locked: layer.locked,
        appliedRecipe: mapAppliedRecipe(layer.appliedRecipe),
      };
      continue;
    }

    const sourceKey = `${layer.id}:src`;
    let sourceEntry: RenderSource | null = null;

    switch (layer.content.kind) {
      case "background-color":
        sourceEntry = {
          kind: "solid",
          color: layer.content.backgroundColor,
        };
        break;
      case "raster":
        if (!layer.content.dataUrl.trim()) {
          sourceEntry = { kind: "none" };
        } else {
          sourceEntry = {
            kind: "raster-data-url",
            dataUrl: layer.content.dataUrl,
            mimeType: layer.content.mimeType,
            fileName: layer.content.fileName,
            variant: layer.content.variant,
          };
        }
        break;
      case "global":
        sourceEntry = { kind: "none" };
        break;
      case "svg":
        sourceEntry = { kind: "svg-text", svg: layer.content.svgText };
        break;
      case "text":
        sourceEntry = {
          kind: "text",
          text: layer.content.text,
          fontFamily: layer.content.fontFamily,
          fontSize: layer.content.fontSize,
          fontWeight: layer.content.fontWeight,
          lineHeight: layer.content.lineHeight,
          letterSpacing: layer.content.letterSpacing,
          fill: layer.content.fill,
          align: layer.content.align,
        };
        break;
      default:
        sourceEntry = { kind: "none" };
        break;
    }

    const sourceId = sourceEntry.kind === "none" ? null : sourceKey;
    if (sourceId) {
      sources[sourceId] = sourceEntry;
    }

    layersOut.push({
      id: layer.id,
      layerType: layer.type,
      name: layer.name,
      visible: layer.visible,
      order: layer.order,
      locked: layer.locked,
      transform: { ...layer.transform },
      sourceId,
      appliedRecipe: mapAppliedRecipe(layer.appliedRecipe),
    });
  }

  return {
    schemaVersion: RENDER_DESCRIPTION_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    canvas: { ...state.canvas },
    sources,
    layers: layersOut,
    global,
  };
}
