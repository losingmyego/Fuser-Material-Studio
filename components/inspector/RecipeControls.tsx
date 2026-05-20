"use client";

import * as React from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  recipeIssuesBlockPersistence,
  validateAppliedRecipe,
  type RecipeValidationResult,
} from "@/lib/recipe-effect-validation";
import { defaultSavedStyleName } from "@/lib/saved-style-factory";
import {
  lookupParamMeta,
  paramKeysInOriginalOrder,
} from "@/lib/recipe-param-metadata";
import type { JsonValue } from "@/schemas/json";
import type { Layer } from "@/schemas/layer";
import type { EffectParamMeta } from "@/schemas/recipe";
import { GRADIENT_MAP_CUSTOM_MODE } from "@/rendering/effects/gradientMapPresets";
import { useMaterialLabStore } from "@/state/useMaterialLabStore";

const GRADIENT_STOP_SLIDER_GAP = 0.01;

function readParamNumber01(
  merged: Record<string, JsonValue>,
  key: string,
  fallback: number,
): number {
  const v = merged[key];
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

function fallbackMetaForValue(
  key: string,
  value: JsonValue,
): EffectParamMeta {
  if (typeof value === "number") {
    return { value, min: -1e6, max: 1e6, step: 0.01, description: key };
  }
  if (typeof value === "boolean") {
    return { value, description: key };
  }
  if (typeof value === "string") {
    return { value, description: key };
  }
  return { value: String(JSON.stringify(value)), description: key };
}

function RecipeParamControl(props: {
  paramKey: string;
  meta: EffectParamMeta;
  rawValue: JsonValue;
  disabled: boolean;
  onChange: (v: JsonValue) => void;
  /** When set, overrides `meta.min` / `meta.max` for the numeric slider + clamped input. */
  sliderMin?: number;
  sliderMax?: number;
}) {
  const { paramKey, meta, rawValue, disabled, onChange, sliderMin, sliderMax } = props;
  const label = meta.description ?? paramKey;
  const unit = meta.unit ? ` ${meta.unit}` : "";
  const effMin = sliderMin ?? meta.min;
  const effMax = sliderMax ?? meta.max;
  const showPercentOfUnit =
    meta.unit?.trim() === "%" && meta.min === 0 && meta.max === 1;

  if (typeof rawValue === "boolean") {
    return (
      <div className="flex items-center justify-between gap-2 py-1">
        <span className="text-neutral-700">{label}</span>
        <Switch
          disabled={disabled}
          checked={rawValue}
          onCheckedChange={(v) => onChange(v)}
        />
      </div>
    );
  }

  if (
    typeof rawValue === "number" &&
    effMin !== undefined &&
    effMax !== undefined
  ) {
    const step = meta.step ?? (effMax - effMin > 50 ? 1 : 0.01);
    const displayScalar = showPercentOfUnit
      ? Math.round(rawValue * 100)
      : rawValue;
    return (
      <div className="space-y-1 py-1">
        <div className="flex justify-between gap-2 text-neutral-700">
          <span>{label}</span>
          <span className="font-mono text-neutral-600">
            {displayScalar}
            {unit}
          </span>
        </div>
        <Slider
          disabled={disabled}
          min={effMin}
          max={effMax}
          step={step}
          value={[rawValue]}
          onValueChange={(v) => onChange(v[0] ?? rawValue)}
        />
        <Input
          disabled={disabled}
          className="font-mono text-xs"
          type="number"
          value={Number.isFinite(rawValue) ? rawValue : 0}
          min={effMin}
          max={effMax}
          step={step}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isFinite(n)) return;
            const clamped = Math.min(effMax, Math.max(effMin, n));
            onChange(clamped);
          }}
        />
      </div>
    );
  }

  if (typeof rawValue === "string" && meta.options?.length) {
    return (
      <div className="space-y-1 py-1">
        <Label className="text-neutral-700">{label}</Label>
        <Select
          disabled={disabled}
          value={rawValue}
          onValueChange={(v) => onChange(v)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {meta.options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (typeof rawValue === "number") {
    return (
      <div className="space-y-1 py-1">
        <Label className="text-neutral-700">{label}</Label>
        <Input
          disabled={disabled}
          className="font-mono text-xs"
          type="number"
          value={rawValue}
          step={meta.step ?? "any"}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (!Number.isFinite(n)) return;
            onChange(n);
          }}
        />
      </div>
    );
  }

  if (typeof rawValue === "string") {
    return (
      <div className="space-y-1 py-1">
        <Label className="text-neutral-700">{label}</Label>
        <Input
          disabled={disabled}
          className="text-xs"
          value={rawValue}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1 py-1">
      <Label className="text-neutral-700">{label}</Label>
      <pre className="max-h-24 overflow-auto rounded border border-neutral-200 bg-neutral-50 p-1 text-[10px]">
        {JSON.stringify(rawValue, null, 2)}
      </pre>
      <p className="text-[10px] text-neutral-500">
        Complex values are view-only here; use Styles → export/import JSON for advanced edits.
      </p>
    </div>
  );
}

export function RecipeControls(props: { layer: Layer | null }) {
  const { layer } = props;
  const originalRecipes = useMaterialLabStore((s) => s.originalRecipes);
  const applyRecipe = useMaterialLabStore((s) => s.applyOriginalRecipeToLayer);
  const clearRecipe = useMaterialLabStore((s) => s.clearAppliedRecipe);
  const resetRecipe = useMaterialLabStore(
    (s) => s.resetAppliedRecipeFromOriginal,
  );
  const patchParam = useMaterialLabStore((s) => s.patchAppliedRecipeParam);
  const setFxEnabled = useMaterialLabStore((s) => s.setAppliedEffectEnabled);
  const saveAppliedRecipeAsNewStyle = useMaterialLabStore(
    (s) => s.saveAppliedRecipeAsNewStyle,
  );

  const [saveDialogOpen, setSaveDialogOpen] = React.useState(false);
  const [saveStyleNameDraft, setSaveStyleNameDraft] = React.useState("");
  const [recipeNotice, setRecipeNotice] = React.useState<{
    layerId: string;
    text: string;
  } | null>(null);

  const firstRecipeId = originalRecipes[0]?.id ?? "";
  const [recipePick, setRecipePick] = React.useState<string | null>(null);
  const chosenRecipeId = recipePick ?? firstRecipeId;

  const applied = layer?.appliedRecipe;
  const original =
    applied &&
    originalRecipes.find((r) => r.id === applied.sourceRecipeId);

  const validation = React.useMemo((): RecipeValidationResult => {
    if (!applied) return { ok: true, issues: [] };
    return validateAppliedRecipe(applied, original ?? null);
  }, [applied, original]);

  const validationErrors = validation.issues.filter((i) => i.severity === "error");
  const validationWarnings = validation.issues.filter(
    (i) => i.severity === "warning",
  );
  const persistenceBlocked = recipeIssuesBlockPersistence(validation.issues);

  const mergedTopLevelParams = React.useMemo((): Record<string, JsonValue> | null => {
    if (!original || !applied) return null;
    return { ...original.defaultParams, ...applied.params };
  }, [original, applied]);

  if (!layer) {
    return (
      <p className="text-xs text-neutral-600">Select a layer to apply recipes.</p>
    );
  }

  const locked = layer.locked;

  const orderedKeys =
    original && applied ? paramKeysInOriginalOrder(original) : [];

  return (
    <div className="space-y-4 pt-1 text-xs">
      {recipeNotice && layer && recipeNotice.layerId === layer.id ? (
        <p
          className="rounded border border-green-200 bg-green-50 p-2 text-[11px] text-green-950"
          role="status"
        >
          {recipeNotice.text}
        </p>
      ) : null}
      {locked && (
        <p className="rounded border border-amber-200 bg-amber-50 p-2 text-amber-900">
          Layer is locked. Unlock to apply or edit recipes.
        </p>
      )}

      <div className="space-y-2">
        <div className="font-medium text-neutral-800">Apply from catalog</div>
        <div className="flex flex-col gap-2">
          <Select
            disabled={locked || originalRecipes.length === 0}
            value={chosenRecipeId || undefined}
            onValueChange={setRecipePick}
          >
            <SelectTrigger>
              <SelectValue placeholder="Choose recipe" />
            </SelectTrigger>
            <SelectContent>
              {originalRecipes.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              className="text-xs"
              disabled={locked || !chosenRecipeId}
              onClick={() =>
                chosenRecipeId && applyRecipe(layer.id, chosenRecipeId)
              }
            >
              Apply recipe
            </Button>
            <Button
              type="button"
              className="border-dashed text-xs"
              disabled={locked || !applied}
              onClick={() => clearRecipe(layer.id)}
            >
              Remove recipe
            </Button>
          </div>
        </div>
      </div>

      {applied && (
        <>
          {(validationErrors.length > 0 || validationWarnings.length > 0) && (
            <div
              className={`rounded border p-2 text-xs ${
                validationErrors.length > 0
                  ? "border-red-300 bg-red-50 text-red-950"
                  : "border-amber-300 bg-amber-50 text-amber-950"
              }`}
              role="status"
            >
              <div className="font-medium">
                Recipe validation
                {validationErrors.length > 0
                  ? " — errors"
                  : " — notices"}
              </div>
              {persistenceBlocked ? (
                <p className="mt-1 text-[11px] font-medium opacity-95">
                  Save and JSON export are blocked until validation passes: fix params, disable
                  problematic effect steps, or choose a catalog recipe that is fully implemented.
                </p>
              ) : null}
              <div className="mt-1 text-[11px] opacity-90">
                {applied.sourceRecipeName} ({applied.sourceRecipeId})
              </div>
              {validationErrors.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {validationErrors.map((i, idx) => (
                    <li key={`e-${idx}-${i.effectIndex}-${i.paramKey ?? i.kind}`}>
                      <span className="font-mono">{i.effectType}</span>
                      {i.paramKey ? (
                        <>
                          {" "}
                          · param <span className="font-mono">{i.paramKey}</span>
                        </>
                      ) : null}
                      : {i.message}
                      {i.processorWillNoOp ? (
                        <span className="block text-[10px] text-red-900/80">
                          Effect pass will no-op until fixed.
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              {validationWarnings.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {validationWarnings.map((i, idx) => (
                    <li key={`w-${idx}-${i.effectIndex}-${i.kind}`}>
                      <span className="font-mono">{i.effectType}</span>: {i.message}
                      {i.processorWillNoOp ? (
                        <span className="block text-[10px] opacity-80">
                          No renderer for this step yet (preview may omit it).
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="space-y-2 border-t border-neutral-200 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-medium text-neutral-800">Applied</div>
                <div className="text-neutral-600">
                  {applied.sourceRecipeName}
                  {applied.styleName ? (
                    <span className="block text-[11px] text-neutral-500">
                      From saved style: {applied.styleName}{" "}
                      <span className="font-mono">({applied.styleId})</span>
                    </span>
                  ) : null}
                </div>
              </div>
              <Button
                type="button"
                className="bg-neutral-800 text-white hover:bg-neutral-700 text-xs"
                disabled={locked}
                onClick={() => resetRecipe(layer.id)}
              >
                Reset to original defaults
              </Button>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                className="w-full border-dashed text-xs"
                disabled={locked || persistenceBlocked}
                title={
                  persistenceBlocked
                    ? "Fix validation issues before saving a style."
                    : "Save current stack and params as a new user style"
                }
                onClick={() => {
                  setSaveStyleNameDraft("");
                  setRecipeNotice(null);
                  setSaveDialogOpen(true);
                }}
              >
                Save as New Style
              </Button>
              <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Save as New Style</DialogTitle>
                    <DialogDescription>
                      Stores a JSON-serializable copy in localStorage. Original catalog recipes are
                      never modified. Empty name uses the generated default.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2">
                    <Label htmlFor="save-style-name">Style name</Label>
                    <Input
                      id="save-style-name"
                      placeholder={
                        applied ? defaultSavedStyleName(applied) : "Style name"
                      }
                      value={saveStyleNameDraft}
                      onChange={(e) => setSaveStyleNameDraft(e.target.value)}
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      className="text-xs"
                      onClick={() => setSaveDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      className="bg-neutral-800 text-white hover:bg-neutral-700 text-xs"
                      disabled={locked || persistenceBlocked}
                      onClick={() => {
                        const ok = saveAppliedRecipeAsNewStyle(
                          layer.id,
                          saveStyleNameDraft,
                        );
                        if (ok) {
                          setSaveDialogOpen(false);
                          setRecipeNotice({
                            layerId: layer.id,
                            text: "Style saved — open the Styles tab to apply it or export JSON.",
                          });
                        }
                      }}
                    >
                      Save
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            {!original && (
              <p className="rounded border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-950">
                Catalog entry missing for this recipe id — &quot;Reset to original defaults&quot; may not
                restore frozen catalog params until you apply a recipe from the list again.
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-neutral-200 pt-3">
            <div className="font-medium text-neutral-800">Effect stack</div>
            <Accordion type="multiple" className="w-full">
              {applied.effectStack.map((fx) => (
                <AccordionItem key={fx.id} value={fx.id}>
                  <AccordionTrigger className="py-2 text-left text-xs">
                    <span className="mr-2">{fx.label}</span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      {fx.type}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-2">
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                      <span className="text-neutral-700">Enabled</span>
                      <Switch
                        disabled={locked}
                        checked={fx.enabled}
                        onCheckedChange={(v) =>
                          setFxEnabled(layer.id, fx.id, v)
                        }
                      />
                    </div>
                    <div className="pt-2 text-[10px] text-neutral-500">
                      Parameters for this stage are listed under &quot;Advanced
                      parameters&quot; (single source of truth on the layer).
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

          {original && (
            <div className="space-y-2 border-t border-neutral-200 pt-3">
              <div className="font-medium text-neutral-800">
                Advanced parameters
              </div>
              <div className="divide-y divide-neutral-100">
                {orderedKeys
                  .filter((key) => {
                    if (key !== "gradientMapColor3Stop") return true;
                    const c3 = mergedTopLevelParams?.gradientMapColor3;
                    return typeof c3 === "string" && c3.trim() !== "";
                  })
                  .map((key) => {
                  const rawValue =
                    (applied.params[key] ?? original.defaultParams[key]) as JsonValue;
                  const meta =
                    lookupParamMeta(original, key) ??
                    fallbackMetaForValue(key, rawValue);

                  let sliderMin: number | undefined;
                  let sliderMax: number | undefined;
                  const modeRaw = mergedTopLevelParams?.gradientMap;
                  const mode =
                    typeof modeRaw === "string" ? modeRaw.trim() : "";
                  if (
                    mode === GRADIENT_MAP_CUSTOM_MODE &&
                    mergedTopLevelParams &&
                    (key === "gradientMapColor1Stop" ||
                      key === "gradientMapColor3Stop" ||
                      key === "gradientMapColor2Stop")
                  ) {
                    const G = GRADIENT_STOP_SLIDER_GAP;
                    const s1 = readParamNumber01(
                      mergedTopLevelParams,
                      "gradientMapColor1Stop",
                      0,
                    );
                    const s3 = readParamNumber01(
                      mergedTopLevelParams,
                      "gradientMapColor3Stop",
                      0.5,
                    );
                    const s2 = readParamNumber01(
                      mergedTopLevelParams,
                      "gradientMapColor2Stop",
                      1,
                    );
                    const c3raw = mergedTopLevelParams.gradientMapColor3;
                    const hasMid =
                      typeof c3raw === "string" && c3raw.trim() !== "";

                    if (hasMid) {
                      if (key === "gradientMapColor1Stop") {
                        sliderMax = Math.min(1, s3 - G, s2 - 2 * G);
                      } else if (key === "gradientMapColor3Stop") {
                        sliderMin = Math.max(0, s1 + G);
                        sliderMax = Math.min(1, s2 - G);
                      } else if (key === "gradientMapColor2Stop") {
                        sliderMin = Math.max(0, s3 + G);
                      }
                    } else {
                      if (key === "gradientMapColor1Stop") {
                        sliderMax = Math.min(1, s2 - G);
                      } else if (key === "gradientMapColor2Stop") {
                        sliderMin = Math.max(0, s1 + G);
                      }
                    }

                    if (
                      sliderMin !== undefined &&
                      sliderMax !== undefined &&
                      sliderMax < sliderMin
                    ) {
                      sliderMin = undefined;
                      sliderMax = undefined;
                    }
                    if (
                      sliderMin !== undefined &&
                      sliderMax !== undefined &&
                      sliderMax - sliderMin < G * 0.25
                    ) {
                      sliderMin = undefined;
                      sliderMax = undefined;
                    }
                    if (sliderMin !== undefined) {
                      sliderMin = Math.max(0, Math.min(1, sliderMin));
                    }
                    if (sliderMax !== undefined) {
                      sliderMax = Math.max(0, Math.min(1, sliderMax));
                    }
                  }

                  return (
                    <RecipeParamControl
                      key={key}
                      paramKey={key}
                      meta={{ ...meta, description: meta.description ?? key }}
                      rawValue={rawValue}
                      disabled={locked}
                      onChange={(v) => patchParam(layer.id, key, v)}
                      sliderMin={sliderMin}
                      sliderMax={sliderMax}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
