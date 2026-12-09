import type { ElementType, ReportElement } from "../../../../types";
import { defsOf, type PropDef } from "./types";
import { commonCoverage } from "./common";
import { textCoverage } from "./text";
import { rectangleCoverage } from "./rectangle";
import { lineCoverage } from "./line";
import { imageCoverage } from "./image";
import { barcodeCoverage } from "./barcode";
import { qrcodeCoverage } from "./qrcode";
import { crosstabCoverage } from "./crosstab";
import { chartCoverage } from "./chart";
import { tableCoverage } from "./table";
import { subreportCoverage } from "./subreport";

// Each type's defs are typed against its own element; the panel evaluates them on the live element.
const asAny = <T,>(defs: PropDef<T>[]) => defs as unknown as PropDef<ReportElement>[];

const common = asAny(defsOf(commonCoverage));
const byType: Record<ElementType, PropDef<ReportElement>[]> = {
  text: asAny(defsOf(textCoverage)),
  rectangle: asAny(defsOf(rectangleCoverage)),
  line: asAny(defsOf(lineCoverage)),
  image: asAny(defsOf(imageCoverage)),
  barcode: asAny(defsOf(barcodeCoverage)),
  qrcode: asAny(defsOf(qrcodeCoverage)),
  crosstab: asAny(defsOf(crosstabCoverage)),
  chart: asAny(defsOf(chartCoverage)),
  table: asAny(defsOf(tableCoverage)),
  subreport: asAny(defsOf(subreportCoverage)),
};

/** Common defs followed by the element type's own. */
export function schemaFor(type: ElementType): PropDef<ReportElement>[] {
  return common.concat(byType[type]);
}
