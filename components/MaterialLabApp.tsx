"use client";

import { CanvasPreview } from "@/components/canvas/CanvasPreview";
import { GlobalErrorBanner } from "@/components/GlobalErrorBanner";
import { InspectorPanel } from "@/components/inspector/InspectorPanel";
import { LayerPanel } from "@/components/layers/LayerPanel";

export function MaterialLabApp() {
  return (
    <div className="flex h-full min-h-0 flex-col bg-white text-neutral-900">
      <header className="flex shrink-0 items-center border-b border-neutral-200 px-4 py-2">
        <h1 className="text-sm font-semibold">Fuser Material Lab</h1>
      </header>
      <GlobalErrorBanner />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 md:grid-cols-[260px_1fr_320px] md:divide-x md:divide-neutral-200">
        <aside className="min-h-0 overflow-y-auto p-3">
          <LayerPanel />
        </aside>
        <main className="flex min-h-0 flex-col overflow-hidden border-t border-neutral-200 p-3 md:border-t-0">
          <CanvasPreview />
        </main>
        <aside className="min-h-0 overflow-y-auto border-t border-neutral-200 p-3 md:border-t-0">
          <InspectorPanel />
        </aside>
      </div>
    </div>
  );
}
