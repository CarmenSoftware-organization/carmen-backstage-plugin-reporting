/**
 * Border edit rules. A change to one field of an edge writes only that field:
 * switching the style never resets width or colour.
 */
import type { BorderStyle, Borders } from "../../../../types";
import type { PathWrite } from "../../../../utils/pathWrite";

export interface BorderChange {
  style?: BorderStyle;
  width?: number;
  color?: string;
}

/**
 * - style "none" removes the edge;
 * - a style on an absent edge creates it with width 1 and black;
 * - any other change on an existing edge writes `borders.<side>.<field>` only;
 * - width/colour on an absent edge are ignored (the inputs are disabled there).
 */
export function bordersWrites(
  current: Borders | undefined, side: keyof Borders, change: BorderChange,
): PathWrite[] {
  const edge = current?.[side];
  const base = `borders.${side}`;
  if (change.style === "none") return edge ? [{ path: base, value: undefined }] : [];
  if (!edge) {
    if (!change.style) return [];
    return [{ path: base, value: { style: change.style, width: change.width ?? 1, color: change.color ?? "#000000" } }];
  }
  const writes: PathWrite[] = [];
  if (change.style !== undefined) writes.push({ path: `${base}.style`, value: change.style });
  if (change.width !== undefined) writes.push({ path: `${base}.width`, value: change.width });
  if (change.color !== undefined) writes.push({ path: `${base}.color`, value: change.color });
  return writes;
}
