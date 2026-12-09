/**
 * Property schema: each element type declares one `PropDef` per editable
 * property, and a `Coverage<T>` makes the compiler reject a schema that
 * forgets a field of the element type (list it or mark it `notInPanel`).
 */
import type { Dict } from "../../../../i18n/en";

export type EditorKind =
  | "text" | "textarea" | "number" | "length" | "color" | "switch" | "select"
  | "segmented" | "field" | "fontFamily" | "bandTypes" | "padding" | "borders";

export type Unit = "ruler" | "px" | "pt" | "deg" | "pct";

export type SectionId =
  | "basic" | "layout" | "text" | "font" | "appearance" | "border" | "padding" | "data" | "behavior";

/** Section render order. */
export const SECTION_ORDER: readonly SectionId[] = [
  "basic", "layout", "text", "font", "appearance", "border", "padding", "data", "behavior",
];

/** Keys of `Dict["props"]` whose value is a plain string. */
export type PropsKey = {
  [K in keyof Dict["props"]]: Dict["props"][K] extends string ? K : never;
}[keyof Dict["props"]];

export interface PropDef<T> {
  /** Dotted path into the element (also the `expressions` key when `bind`). */
  key: string;
  label: PropsKey;
  help: PropsKey;
  section: SectionId;
  editor: EditorKind;
  unit?: Unit;
  options?: { value: string; label: PropsKey | string }[];
  bind?: boolean;
  showIf?: (el: T) => boolean;
  default?: unknown;
  /** Absent ⇔ `default`: shown as `default` when absent; picking the default writes `undefined`. */
  optional?: boolean;
  min?: number;
  max?: number;
  step?: number;
  /** Label on its own line, editor spans the full row width. */
  wide?: boolean;
}

export interface NotInPanel {
  notInPanel: string;
}

export type Coverage<T> = { [K in keyof Required<T>]: PropDef<T>[] | NotInPanel };

/** Flattens a coverage map into its defs, in declaration order. */
export function defsOf<T>(c: Coverage<T>): PropDef<T>[] {
  const out: PropDef<T>[] = [];
  Object.keys(c).forEach((k) => {
    const v = (c as Record<string, PropDef<T>[] | NotInPanel>)[k];
    if (Array.isArray(v)) out.push(...v);
  });
  return out;
}
