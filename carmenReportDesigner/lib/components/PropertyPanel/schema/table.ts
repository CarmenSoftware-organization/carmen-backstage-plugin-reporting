import type { TableElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<TableElement, keyof BaseElement>;

export const tableCoverage: Coverage<T> = {
  tableData: { notInPanel: "bespoke TableEditor and cell properties" },
  repeatHeader: [{ key: "repeatHeader", label: "repeatHeader", help: "helpRepeatHeader", section: "behavior", editor: "switch" }],
  dataField: [{ key: "dataField", label: "dataField", help: "helpTableDataField", section: "data", editor: "field", optional: true }],
};
