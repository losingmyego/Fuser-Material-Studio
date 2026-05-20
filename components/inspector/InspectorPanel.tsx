"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ContentControls } from "@/components/inspector/ContentControls";
import { RecipeControls } from "@/components/inspector/RecipeControls";
import { SavedStylesSection } from "@/components/inspector/SavedStylesSection";
import { TransformControls } from "@/components/inspector/TransformControls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMaterialLabStore, useRenderDescription } from "@/state/useMaterialLabStore";

export function InspectorPanel() {
  const description = useRenderDescription();
  const selectedLayer = useMaterialLabStore((s) =>
    s.layers.find((l) => l.id === s.selectedLayerId) ?? null,
  );
  const renameLayer = useMaterialLabStore((s) => s.renameLayer);
  const setLayerLocked = useMaterialLabStore((s) => s.setLayerLocked);
  const setLayerVisible = useMaterialLabStore((s) => s.setLayerVisible);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-neutral-900">Inspector</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" className="shrink-0">
              About
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Fuser Material Lab</DialogTitle>
              <DialogDescription>
                Recipe authoring and live WebGL preview for the future Fuser
                Studio stack. The GPU compositor consumes{" "}
                <code className="font-mono text-xs">RenderDescription</code>{" "}
                only; Phases 0–4C cover foundation through tonal, blur, grain,
                procedural scale, and degradation effects. See{" "}
                <code className="font-mono text-xs">
                  rendering/ARCHITECTURE_NOTES.md
                </code>
                .
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="layer">
        <TabsList className="w-full justify-stretch">
        <TabsTrigger className="flex-1" value="layer">
          Layer
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="recipe">
          Recipe
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="styles">
          Styles
        </TabsTrigger>
      </TabsList>
      <p className="pt-2 text-[10px] leading-snug text-neutral-500">
        Workflow: pick a layer → <strong className="font-medium">Recipe</strong> to apply
        and edit → <strong className="font-medium">Styles</strong> to import/export JSON.
        PNG export is under Preview.
      </p>
        <TabsContent value="layer">
          <div className="space-y-4 pt-1 text-xs">
            <div className="space-y-2">
              <div className="space-y-1">
                <Label htmlFor="layer-name">Name</Label>
                <Input
                  id="layer-name"
                  placeholder="No selection"
                  disabled={!selectedLayer || selectedLayer.locked}
                  value={selectedLayer?.name ?? ""}
                  onChange={(e) =>
                    selectedLayer &&
                    renameLayer(selectedLayer.id, e.target.value)
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Type</Label>
                <Input readOnly value={selectedLayer?.type ?? "—"} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-700">Visible</span>
                <Switch
                  disabled={!selectedLayer}
                  checked={selectedLayer?.visible ?? false}
                  onCheckedChange={(v) =>
                    selectedLayer && setLayerVisible(selectedLayer.id, v)
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-700">Locked</span>
                <Switch
                  disabled={!selectedLayer}
                  checked={selectedLayer?.locked ?? false}
                  onCheckedChange={(v) =>
                    selectedLayer && setLayerLocked(selectedLayer.id, v)
                  }
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-neutral-800">Transform</div>
              <TransformControls layer={selectedLayer} />
            </div>
            <div className="space-y-1">
              <div className="text-neutral-800">Content</div>
              <ContentControls layer={selectedLayer} />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="recipe">
          <RecipeControls layer={selectedLayer} />
        </TabsContent>
        <TabsContent value="styles">
          <SavedStylesSection />
        </TabsContent>
      </Tabs>

      <Accordion type="single" collapsible>
        <AccordionItem value="render-description">
          <AccordionTrigger className="text-xs">
            RenderDescription (debug)
          </AccordionTrigger>
          <AccordionContent>
            <pre className="max-h-48 overflow-auto rounded border border-neutral-200 bg-neutral-50 p-2 text-[10px] leading-snug text-neutral-800">
              {JSON.stringify(description, null, 2)}
            </pre>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
