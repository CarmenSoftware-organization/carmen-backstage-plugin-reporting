import type { QRCodeElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<QRCodeElement, keyof BaseElement>;

export const qrcodeCoverage: Coverage<T> = {
  value: [{ key: "value", label: "value", help: "helpQrValue", section: "data", editor: "text", bind: true }],
  errorLevel: [{
    key: "errorLevel", label: "errorCorrection", help: "helpErrorLevel", section: "appearance", editor: "select",
    options: [
      { value: "L", label: "L (7%)" },
      { value: "M", label: "M (15%)" },
      { value: "Q", label: "Q (25%)" },
      { value: "H", label: "H (30%)" },
    ],
  }],
  size: [{ key: "size", label: "qrSize", help: "helpQrSize", section: "appearance", editor: "number", unit: "px", min: 1 }],
  dataField: [{ key: "dataField", label: "dataField", help: "helpQrDataField", section: "data", editor: "field", optional: true }],
};
