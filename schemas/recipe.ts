import type { JsonValue } from "@/schemas/json";

export interface EffectParamMeta {
  value: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  unit?: string;
  description?: string;
}

export interface EffectDefinition {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
  params: Record<string, EffectParamMeta>;
}

export interface EffectInstance {
  id: string;
  type: string;
  label: string;
  enabled: boolean;
  params: Record<string, JsonValue>;
}

export interface OriginalRecipe {
  id: string;
  name: string;
  version: string;
  description: string;
  emotionalTone: string;
  recommendedUse: string[];
  immutable: true;
  effectStack: EffectDefinition[];
  defaultParams: Record<string, JsonValue>;
}
