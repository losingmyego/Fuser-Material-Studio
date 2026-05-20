/**
 * Recursive readonly typing for frozen object graphs (catalog / config data).
 */
export type DeepReadonly<T> = T extends (infer U)[]
  ? readonly DeepReadonly<U>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

/**
 * Recursively `Object.freeze`s plain objects and arrays in `value`.
 * Primitives and `null` are returned as-is.
 */
export function deepFreeze<T>(value: T): DeepReadonly<T> {
  if (value === null || typeof value !== "object") {
    return value as DeepReadonly<T>;
  }

  if (Object.isFrozen(value)) {
    return value as DeepReadonly<T>;
  }

  for (const key of Object.getOwnPropertyNames(value)) {
    const child = (value as Record<string, unknown>)[key];
    if (child !== null && typeof child === "object") {
      deepFreeze(child);
    }
  }

  return Object.freeze(value) as DeepReadonly<T>;
}
