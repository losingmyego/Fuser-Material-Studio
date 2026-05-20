import type { EffectParamMeta } from "@/schemas/recipe";

/** Build {@link EffectParamMeta} entries for original recipe definitions. */
export function pm(
  value: number | string | boolean,
  opts?: Partial<
    Pick<
      EffectParamMeta,
      "min" | "max" | "step" | "options" | "unit" | "description"
    >
  >,
): EffectParamMeta {
  return { value, ...opts };
}
