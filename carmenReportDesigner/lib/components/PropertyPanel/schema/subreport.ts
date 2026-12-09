import type { SubreportElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<SubreportElement, keyof BaseElement>;

export const subreportCoverage: Coverage<T> = {
  reportId: { notInPanel: "bespoke report picker" },
  reportPath: { notInPanel: "bespoke report picker" },
  parameters: { notInPanel: "bespoke parameter rows" },
  subParts: { notInPanel: "render-only" },
  masterField: [{ key: "masterField", label: "masterField", help: "helpMasterField", section: "data", editor: "field", optional: true }],
  childField: [{ key: "childField", label: "childField", help: "helpChildField", section: "data", editor: "field", optional: true }],
};
