import type { RectangleElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<RectangleElement, keyof BaseElement>;

export const rectangleCoverage: Coverage<T> = {
  fillColor: [{ key: "fillColor", label: "fillColor", help: "helpFillColor", section: "appearance", editor: "color", bind: true }],
  borderColor: [{ key: "borderColor", label: "borderColor", help: "helpBorderColor", section: "appearance", editor: "color", bind: true }],
  borderWidth: [{
    key: "borderWidth", label: "borderWidth", help: "helpBorderWidth", section: "appearance",
    editor: "number", unit: "px", min: 0, bind: true,
  }],
  borderRadius: [{
    key: "borderRadius", label: "cornerRadius", help: "helpCornerRadius", section: "appearance",
    editor: "number", unit: "px", min: 0,
  }],
  borders: [{ key: "borders", label: "borders", help: "helpRectBorders", section: "border", editor: "borders", wide: true }],
};
