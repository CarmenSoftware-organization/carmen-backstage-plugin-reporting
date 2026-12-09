import type { TextElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<TextElement, keyof BaseElement>;

export const textCoverage: Coverage<T> = {
  dataField: { notInPanel: "deprecated, folded into content on load" },
  expression: { notInPanel: "deprecated, folded into content on load" },
  content: [{ key: "content", label: "text", help: "helpContent", section: "text", editor: "textarea", wide: true }],
  font: [
    { key: "font.family", label: "font", help: "helpFontFamily", section: "font", editor: "fontFamily", bind: true },
    { key: "font.size", label: "size", help: "helpFontSize", section: "font", editor: "number", unit: "pt", min: 1, bind: true },
    { key: "font.color", label: "color", help: "helpFontColor", section: "font", editor: "color", bind: true },
    { key: "font.bold", label: "bold", help: "helpBold", section: "font", editor: "switch" },
    { key: "font.italic", label: "italic", help: "helpItalic", section: "font", editor: "switch" },
    { key: "font.underline", label: "underline", help: "helpUnderline", section: "font", editor: "switch" },
  ],
  backgroundColor: [{
    key: "backgroundColor", label: "background", help: "helpBackground", section: "appearance", editor: "color", bind: true,
  }],
  horizontalAlign: [{
    key: "horizontalAlign", label: "hAlign", help: "helpHAlign", section: "text", editor: "segmented", bind: true,
    options: [{ value: "left", label: "left" }, { value: "center", label: "center" }, { value: "right", label: "right" }],
  }],
  verticalAlign: [{
    key: "verticalAlign", label: "vAlign", help: "helpVAlign", section: "text", editor: "segmented", bind: true,
    options: [{ value: "top", label: "top" }, { value: "middle", label: "center" }, { value: "bottom", label: "bottom" }],
  }],
  wordWrap: [{ key: "wordWrap", label: "wordWrap", help: "helpWordWrap", section: "text", editor: "switch" }],
  autoSize: [{ key: "autoSize", label: "autoSize", help: "helpAutoSize", section: "text", editor: "switch" }],
  autoShrink: [{
    key: "autoShrink", label: "autoShrink", help: "helpAutoShrink", section: "text",
    editor: "switch", optional: true, default: false,
  }],
  autoShrinkMinSize: [{
    key: "autoShrinkMinSize", label: "autoShrinkMinSize", help: "helpAutoShrinkMin", section: "text",
    editor: "number", unit: "pt", optional: true, default: 6, min: 1, step: 0.5,
    showIf: (el) => el.autoShrink === true,
  }],
  canShrink: [{
    key: "canShrink", label: "canShrink", help: "helpCanShrink", section: "text",
    editor: "switch", optional: true, default: false,
  }],
  hideZeros: [{
    key: "hideZeros", label: "hideZeros", help: "helpHideZeros", section: "text",
    editor: "switch", optional: true, default: false,
  }],
  borders: [{ key: "borders", label: "border", help: "helpBorders", section: "border", editor: "borders", wide: true }],
  padding: [{ key: "padding", label: "padding", help: "helpPadding", section: "padding", editor: "padding", unit: "px", min: 0, wide: true }],
};
