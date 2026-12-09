import type { SubreportElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<SubreportElement, keyof BaseElement>;

export const subreportCoverage: Coverage<T> = {
  reportId: { notInPanel: "bespoke report picker" },
  reportPath: { notInPanel: "bespoke report picker" },
  parameters: { notInPanel: "bespoke parameter rows" },
  subParts: { notInPanel: "render-only" },
  masterField: { notInPanel: "bespoke: master/child pickers live in SubreportProperties" },
  childField: { notInPanel: "bespoke: childField needs the child report's fields" },
};
