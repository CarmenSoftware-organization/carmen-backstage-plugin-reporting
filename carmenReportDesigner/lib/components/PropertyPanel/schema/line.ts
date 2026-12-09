import type { LineElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<LineElement, keyof BaseElement>;

export const lineCoverage: Coverage<T> = {
  direction: [{
    key: "direction", label: "direction", help: "helpDirection", section: "appearance", editor: "segmented",
    options: [
      { value: "horizontal", label: "horizontal" },
      { value: "vertical", label: "vertical" },
      { value: "diagonal", label: "diagonal" },
    ],
  }],
  color: [{ key: "color", label: "color", help: "helpLineColor", section: "appearance", editor: "color", bind: true }],
  lineWidth: [{
    key: "lineWidth", label: "lineWidth", help: "helpLineWidth", section: "appearance",
    editor: "number", unit: "px", min: 0.25, step: 0.25,
  }],
  style: [{
    key: "style", label: "style", help: "helpLineStyle", section: "appearance", editor: "select",
    options: [
      { value: "solid", label: "solid" },
      { value: "dashed", label: "dashed" },
      { value: "dotted", label: "dotted" },
    ],
  }],
};
