import type { ImageElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<ImageElement, keyof BaseElement>;

export const imageCoverage: Coverage<T> = {
  src: [{ key: "src", label: "imageUrl", help: "helpImageSrc", section: "data", editor: "text", bind: true }],
  objectFit: [{
    key: "objectFit", label: "fit", help: "helpFit", section: "appearance", editor: "select",
    options: [
      { value: "contain", label: "contain" },
      { value: "cover", label: "cover" },
      { value: "fill", label: "stretch" },
    ],
  }],
  dataField: [{ key: "dataField", label: "dataField", help: "helpImageDataField", section: "data", editor: "field", optional: true }],
};
