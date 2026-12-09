import type { ReportElement, TableElement } from "../../../types";
import { useDesignerStore } from "../../store";
import { useT } from "../../i18n";
import { TableEditor } from "../TableEditor/TableEditor";
import { PropSection } from "./PropSection";
import { ExprPrefix } from "./ExprPrefix";
import { CellProperties } from "./CellProperties";

export interface TablePropertiesProps {
  element: TableElement;
  onUpdate: (id: string, updates: Partial<ReportElement>) => void;
}

export function TableProperties({ element, onUpdate }: TablePropertiesProps) {
  const t = useT();
  const cell = useDesignerStore((s) => s.selectedTableCell);

  return (
    <>
      <PropSection title={t.props.tableProps}>
        <TableEditor element={element} onUpdate={onUpdate} />
      </PropSection>
      {/* Cell bindings are stored on the table element under the cell's path. */}
      {cell && cell.elementId === element.id && (
        <ExprPrefix value={`tableData.cells.${cell.row}.${cell.col}.`}>
          <CellProperties element={element} rowIndex={cell.row} colIndex={cell.col} onUpdate={onUpdate} />
        </ExprPrefix>
      )}
    </>
  );
}
