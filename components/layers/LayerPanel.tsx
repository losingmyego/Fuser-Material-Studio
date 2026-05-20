"use client";

import { AddLayerMenu } from "@/components/layers/AddLayerMenu";
import { LayerRow } from "@/components/layers/LayerRow";
import { useLayersForList } from "@/state/useMaterialLabStore";

export function LayerPanel() {
  const layers = useLayersForList();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-neutral-900">Layers</h2>
        <AddLayerMenu />
      </div>
      <p className="text-xs text-neutral-600">
        Top of list = front of stack (drawn on top). Use arrows to reorder.
      </p>
      {layers.length === 0 ? (
        <p className="text-xs text-neutral-500">No layers.</p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {layers.map((layer) => (
            <li key={layer.id}>
              <LayerRow layer={layer} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
