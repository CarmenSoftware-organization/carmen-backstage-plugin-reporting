import type { BaseElement } from "../../../../types";
import type { Coverage } from "./types";

export const commonCoverage: Coverage<BaseElement> = {
  id: { notInPanel: "identity, never edited" },
  type: { notInPanel: "shown as a badge by ElementProperties" },
  zOrder: { notInPanel: "set by the arrange commands" },
  expressions: { notInPanel: "edited through the ƒ button on bound rows" },
  conditionalFormats: { notInPanel: "bespoke Conditional Format section" },
  boundRow: { notInPanel: "render-only" },
  boundContext: { notInPanel: "render-only" },
  name: [{ key: "name", label: "name", help: "helpName", section: "basic", editor: "text" }],
  x: [{ key: "x", label: "posX", help: "helpX", section: "layout", editor: "length", unit: "ruler", bind: true }],
  y: [{ key: "y", label: "posY", help: "helpY", section: "layout", editor: "length", unit: "ruler", bind: true }],
  width: [{ key: "width", label: "width", help: "helpWidth", section: "layout", editor: "length", unit: "ruler", bind: true }],
  height: [{ key: "height", label: "height", help: "helpHeight", section: "layout", editor: "length", unit: "ruler", bind: true }],
  rotation: [{ key: "rotation", label: "rotation", help: "helpRotation", section: "layout", editor: "number", unit: "deg", bind: true }],
  visible: [{ key: "visible", label: "visible", help: "helpVisible", section: "basic", editor: "switch", bind: true }],
  locked: [{ key: "locked", label: "locked", help: "helpLocked", section: "basic", editor: "switch" }],
  growToBottom: [{
    key: "growToBottom", label: "growToBottom", help: "helpGrowToBottom", section: "behavior",
    editor: "switch", optional: true, default: false,
  }],
  shiftMode: [{
    key: "shiftMode", label: "shiftMode", help: "helpShiftMode", section: "behavior",
    editor: "select", optional: true, default: "always",
    options: [
      { value: "always", label: "shiftAlways" },
      { value: "never", label: "shiftNever" },
      { value: "whenOverlapped", label: "shiftWhenOverlapped" },
    ],
  }],
  printOn: [{ key: "printOn", label: "printOn", help: "helpPrintOn", section: "behavior", editor: "bandTypes", optional: true, wide: true }],
};
