/**
 * Multi-select helpers: which defs several element types share, and whether
 * a property holds the same value on every selected element.
 */
import type { ElementType } from "../../../../types";
import { getPath } from "../../../../utils/pathWrite";
import { schemaFor } from "./index";
import type { PropDef } from "./types";

/** Defs whose `key` is in the schema of every type, in the order of the first type. */
export function sharedDefs(types: ElementType[]): PropDef<object>[] {
  if (types.length === 0) return [];
  const first = schemaFor(types[0]);
  const others = types.slice(1).map((t) => schemaFor(t).map((d) => d.key));
  return first.filter((d) => others.every((keys) => keys.indexOf(d.key) >= 0)) as unknown as PropDef<object>[];
}

/** The first element's value; `mixed` when any two elements differ (compared as JSON). */
export function valueOf(elements: object[], key: string): { value: unknown; mixed: boolean } {
  const first = elements.length > 0 ? getPath(elements[0], key) : undefined;
  const ref = JSON.stringify(first);
  const mixed = elements.some((e) => JSON.stringify(getPath(e, key)) !== ref);
  return { value: mixed ? undefined : first, mixed };
}
