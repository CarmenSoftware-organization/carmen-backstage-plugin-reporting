import type { CrossTabElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<CrossTabElement, keyof BaseElement>;

export const crosstabCoverage: Coverage<T> = {
  rowField: [{ key: "rowField", label: "rowField", help: "helpRowField", section: "data", editor: "field" }],
  columnField: [{ key: "columnField", label: "columnField", help: "helpColumnField", section: "data", editor: "field" }],
  valueField: [{ key: "valueField", label: "valueField", help: "helpValueField", section: "data", editor: "field" }],
  valueFunction: [{
    key: "valueFunction", label: "aggregation", help: "helpAggregation", section: "data", editor: "select",
    options: [
      { value: "sum", label: "sum" },
      { value: "count", label: "count" },
      { value: "avg", label: "avg" },
      { value: "min", label: "min" },
      { value: "max", label: "max" },
    ],
  }],
};
