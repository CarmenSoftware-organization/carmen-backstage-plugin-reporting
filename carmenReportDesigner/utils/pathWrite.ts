/** A single dotted-path write, e.g. `{ path: "font.size", value: 12 }`. `undefined` removes the key. */
export interface PathWrite {
  path: string;
  value: unknown;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function getPath(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let cur: unknown = obj;
  for (let i = 0; i < parts.length; i++) {
    if (!isObj(cur)) return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

function setAt(node: unknown, parts: string[], idx: number, value: unknown): Record<string, unknown> | undefined {
  const existed = isObj(node);
  const base: Record<string, unknown> = existed ? (node as Record<string, unknown>) : {};
  const key = parts[idx];
  const next: Record<string, unknown> = { ...base };
  if (idx === parts.length - 1) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  } else {
    const child = setAt(base[key], parts, idx + 1, value);
    if (child === undefined) delete next[key];
    else next[key] = child;
  }
  // A parent that did not exist and is left empty by a removal is dropped.
  if (!existed && Object.keys(next).length === 0) return undefined;
  return next;
}

/** Immutable dotted-path write. Missing intermediates are created; `undefined` deletes the leaf. */
export function setPath<T extends object>(obj: T, path: string, value: unknown): T {
  return (setAt(obj, path.split("."), 0, value) ?? {}) as T;
}
