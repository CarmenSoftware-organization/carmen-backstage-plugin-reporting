import type { BarcodeElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<BarcodeElement, keyof BaseElement>;

export const barcodeCoverage: Coverage<T> = {
  value: [{ key: "value", label: "value", help: "helpBarcodeValue", section: "data", editor: "text", bind: true }],
  // A stored format outside this list (e.g. "QR") is added to the dropdown by the select editor.
  format: [{
    key: "format", label: "format", help: "helpBarcodeFormat", section: "appearance", editor: "select",
    options: [
      { value: "CODE128", label: "CODE128" },
      { value: "EAN13", label: "EAN13" },
      { value: "CODE39", label: "CODE39" },
    ],
  }],
  showText: [{ key: "showText", label: "displayText", help: "helpShowText", section: "appearance", editor: "switch" }],
  dataField: [{ key: "dataField", label: "dataField", help: "helpBarcodeDataField", section: "data", editor: "field", optional: true }],
};
