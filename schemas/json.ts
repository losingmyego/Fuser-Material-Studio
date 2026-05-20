/** Serializable JSON subset: safe across `structuredClone` and `JSON.stringify`. */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { readonly [key: string]: JsonValue };
