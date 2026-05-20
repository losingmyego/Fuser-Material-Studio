/** Deduped dev warnings when strict recipe params are missing or non-finite. */
const warnedMissingStrictParam = new Set<string>();

export function warnMissingStrictRecipeParam(effectType: string, key: string): void {
  if (process.env.NODE_ENV === "production") return;
  const tag = `${effectType}\0${key}`;
  if (warnedMissingStrictParam.has(tag)) return;
  warnedMissingStrictParam.add(tag);
  console.warn(
    `[Fuser] "${effectType}": merged params missing or non-finite "${key}" — effect pass no-ops. ` +
      `Define in recipe defaultParams or step params.`,
  );
}

export function warnInvalidStrictRecipeStringParam(
  effectType: string,
  key: string,
): void {
  if (process.env.NODE_ENV === "production") return;
  const tag = `${effectType}\0${key}\0string`;
  if (warnedMissingStrictParam.has(tag)) return;
  warnedMissingStrictParam.add(tag);
  console.warn(
    `[Fuser] "${effectType}": param "${key}" missing, wrong type, or not an allowed option — paper pass may no-op.`,
  );
}
