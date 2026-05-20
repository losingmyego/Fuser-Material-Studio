"use client";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { Layer } from "@/schemas/layer";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

export function LayerRow({ layer }: { layer: Layer }) {
  const selectedLayerId = useMaterialLabStore((s) => s.selectedLayerId);
  const selectLayer = useMaterialLabStore((s) => s.selectLayer);
  const setLayerVisible = useMaterialLabStore((s) => s.setLayerVisible);
  const setLayerLocked = useMaterialLabStore((s) => s.setLayerLocked);
  const removeLayer = useMaterialLabStore((s) => s.removeLayer);
  const moveLayerInStack = useMaterialLabStore((s) => s.moveLayerInStack);

  const selected = selectedLayerId === layer.id;
  const recipeLabel = layer.appliedRecipe?.sourceRecipeName ?? "—";

  return (
    <div
      className={`rounded border px-2 py-1.5 text-xs ${
        selected
          ? "border-neutral-800 bg-neutral-100"
          : "border-neutral-200 bg-white"
      }`}
    >
      <button
        type="button"
        className="w-full text-left"
        onClick={() => selectLayer(layer.id)}
      >
        <div className="font-medium text-neutral-900">{layer.name}</div>
        <div className="text-neutral-600">{layer.type}</div>
        <div className="truncate text-neutral-500">Recipe: {recipeLabel}</div>
      </button>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-neutral-100 pt-1">
        <span className="text-neutral-600">Visible</span>
        <Switch
          checked={layer.visible}
          onCheckedChange={(v) => setLayerVisible(layer.id, v)}
          aria-label={`Toggle visibility for ${layer.name}`}
        />
        <span className="text-neutral-600">Lock</span>
        <Switch
          checked={layer.locked}
          onCheckedChange={(v) => setLayerLocked(layer.id, v)}
          aria-label={`Toggle lock for ${layer.name}`}
        />
        <Button
          type="button"
          className="h-7 px-2 text-xs"
          title="Move toward top of stack (more in front)"
          onClick={() => moveLayerInStack(layer.id, "towardTop")}
        >
          Up
        </Button>
        <Button
          type="button"
          className="h-7 px-2 text-xs"
          title="Move toward bottom of stack (more in back)"
          onClick={() => moveLayerInStack(layer.id, "towardBottom")}
        >
          Down
        </Button>
        <Button
          type="button"
          className="h-7 px-2 text-xs text-red-800"
          onClick={() => removeLayer(layer.id)}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
