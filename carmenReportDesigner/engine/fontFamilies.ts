/**
 * Font catalogue for the report engine. DOM-free: shared by the PDF writer, the CLI and the designer.
 *
 * Every name not in the catalogue (legacy Windows names such as "Microsoft YaHei", "Arial" ...)
 * maps to Sarabun. Liberation is used only when a user picks it (or the FastReport converter maps
 * Arial / Times New Roman / Courier New to it).
 *
 * A code point a family has no glyph for is drawn in the family's `fallback`, when it has one, and
 * otherwise (or when that lacks it too) in Sarabun.
 */
import type { Report } from "../types";

export const FALLBACK_FAMILY = "Sarabun";

export type FontStyleKey = "regular" | "bold" | "italic" | "boldItalic";

export interface FontFamilyDef {
  name: string;
  dir: string;
  prefix: string;
  styles: FontStyleKey[];
  /** Draws the code points this family lacks, before Sarabun does. */
  fallback?: string;
}

const ALL: FontStyleKey[] = ["regular", "bold", "italic", "boldItalic"];
const RB: FontStyleKey[] = ["regular", "bold"];

/** In dropdown order. */
export const FONT_FAMILIES: readonly FontFamilyDef[] = [
  { name: "Sarabun", dir: "sarabun", prefix: "Sarabun", styles: ALL },
  { name: "Noto Sans Thai", dir: "noto-sans-thai", prefix: "NotoSansThai", styles: RB },
  { name: "Noto Serif Thai", dir: "noto-serif-thai", prefix: "NotoSerifThai", styles: RB },
  { name: "Prompt", dir: "prompt", prefix: "Prompt", styles: ALL },
  { name: "Kanit", dir: "kanit", prefix: "Kanit", styles: ALL },
  { name: "IBM Plex Sans Thai", dir: "ibm-plex-sans-thai", prefix: "IBMPlexSansThai", styles: RB },
  // Liberation stands in for Arial / Times New Roman / Courier New, which have no Thai: Windows (and
  // so FastReport) draws their Thai in Leelawadee UI, an unlooped face; Noto Sans Thai is the closest
  // free one
  { name: "Liberation Sans", dir: "liberation-sans", prefix: "LiberationSans", styles: ALL, fallback: "Noto Sans Thai" },
  { name: "Liberation Serif", dir: "liberation-serif", prefix: "LiberationSerif", styles: ALL, fallback: "Noto Sans Thai" },
  { name: "Liberation Mono", dir: "liberation-mono", prefix: "LiberationMono", styles: ALL, fallback: "Noto Sans Thai" },
];

const BY_KEY = new Map(FONT_FAMILIES.map((f) => [f.name.toLowerCase(), f.name]));

/** The family that draws what catalogue family `name` lacks, before Sarabun (none for most). */
export function fallbackFamily(name: string): string | undefined {
  return FONT_FAMILIES.find((f) => f.name === name)?.fallback;
}

/** Catalogue name for `name` (case/space-insensitive), else Sarabun. */
export function canonicalFamily(name: string | undefined): string {
  if (typeof name !== "string") return FALLBACK_FAMILY;
  return BY_KEY.get(name.trim().toLowerCase()) ?? FALLBACK_FAMILY;
}

const STYLE_SUFFIX: Record<FontStyleKey, string> = {
  regular: "Regular",
  bold: "Bold",
  italic: "Italic",
  boldItalic: "BoldItalic",
};

export function fontFileName(def: FontFamilyDef, style: FontStyleKey): string {
  return `${def.prefix}-${STYLE_SUFFIX[style]}.ttf`;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function walk(node: unknown, onFamily: (family: string) => void): void {
  if (Array.isArray(node)) {
    for (const n of node) walk(n, onFamily);
    return;
  }
  if (!isObj(node)) return;
  for (const [k, v] of Object.entries(node)) {
    if (k === "font" && isObj(v) && typeof v.family === "string") onFamily(v.family);
    walk(v, onFamily);
  }
}

/**
 * Canonical families used anywhere in elements/styles, with their fallbacks, in catalogue order;
 * always includes Sarabun.
 */
export function usedFamilies(report: Report): string[] {
  const used = new Set<string>([FALLBACK_FAMILY]);
  const collect = (f: string) => {
    const name = canonicalFamily(f);
    used.add(name);
    const fb = fallbackFamily(name);
    if (fb) used.add(fb);
  };
  walk(report.elements, collect);
  walk(report.styles, collect);
  return FONT_FAMILIES.map((f) => f.name).filter((n) => used.has(n));
}

function rewrite(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(rewrite);
  if (!isObj(node)) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === "font" && isObj(v) && typeof v.family === "string") {
      const inner = rewrite(v) as Record<string, unknown>;
      out[k] = { ...inner, family: canonicalFamily(v.family) };
    } else {
      out[k] = rewrite(v);
    }
  }
  return out;
}

/** Deep copy of `node` with every `font.family` replaced by its canonical name. Input is not mutated. */
export function canonicalizeFontsIn<T>(node: T): T {
  return rewrite(node) as T;
}

/** Copy of `report` with every `font.family` replaced by its canonical name. Input is not mutated. */
export function migrateFontFamilies(report: Report): Report {
  return {
    ...report,
    elements: canonicalizeFontsIn(report.elements),
    styles: canonicalizeFontsIn(report.styles),
  };
}
