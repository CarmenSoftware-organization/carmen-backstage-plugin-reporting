import type { BandType } from "../../../types";

/** Band properties that only apply to some band types; every other band row shows on all of them. */
export const BAND_PROP_APPLIES: Record<
  "groupExpression" | "dataSourceId" | "filterExpression" | "sortExpressions" | "printOnBottom" | "keepGroupTogether",
  BandType[]
> = {
  groupExpression: ["groupHeader", "groupFooter"], // the engine pairs a footer with its group level (reportRenderer.ts levelIn)
  // The engine sorts/filters/binds only the data band (reportRenderer.ts sortAndFilterData callers).
  dataSourceId: ["data"],
  filterExpression: ["data"],
  sortExpressions: ["data"],
  printOnBottom: ["reportFooter", "pageFooter"],
  keepGroupTogether: ["groupHeader"],
};

export function bandShows(key: keyof typeof BAND_PROP_APPLIES, type: BandType): boolean {
  return BAND_PROP_APPLIES[key].indexOf(type) !== -1;
}
