/** Property grid body for the selected element(s): one gets every section, several get the shared rows only. */
import { useMemo, type ComponentType } from "react";
import type { Borders, ElementType, ReportElement } from "../../../types";
import { BorderEdit } from "./BorderEdit";
import { bordersWrites, type BorderChange } from "./schema/borders";
import { setPath, type PathWrite } from "../../../utils/pathWrite";
import { useT } from "../../i18n";
import { PropSection } from "./PropSection";
import { PropRow } from "./PropRow";
import { ExprProvider } from "./ExprProvider";
import { SchemaSections } from "./schema/SchemaSections";
import { schemaFor } from "./schema";
import { sharedDefs } from "./schema/multi";
import { ChartProperties } from "./ChartProperties";
import { TableProperties } from "./TableProperties";
import { SubreportProperties } from "./SubreportProperties";

export interface ElementPropertiesProps {
  elements: ReportElement[];
  onUpdate: (id: string, updates: Partial<ReportElement>) => void;
  onWrite: (ids: string[], writes: PathWrite[], discrete?: boolean) => void;
  /** Per-element writes applied as one undo step (multi-select borders / band types). */
  onWriteEach: (groups: { ids: string[]; writes: PathWrite[] }[], discrete?: boolean) => void;
}

/** Bespoke sections for what the schema cannot express (series, table grid, report picker). */
const typeEditors: Record<string, ComponentType<any>> = {
  chart: ChartProperties,
  table: TableProperties,
  subreport: SubreportProperties,
};

const formatItemStyle = { background: "var(--c-bg-sunken)", border: "1px solid var(--c-line)", borderRadius: 4, padding: 6, marginBottom: 4 };
const deleteBtnStyle = { fontSize: 10, padding: "2px 8px", color: "var(--c-danger)" };

export function ElementProperties({ elements, onUpdate, onWrite, onWriteEach }: ElementPropertiesProps) {
  const t = useT();
  const element = elements[0];
  const multi = elements.length > 1;
  const ids = useMemo(() => elements.map((e) => e.id), [elements]);
  const typeKey = elements.map((e) => e.type).join(",");
  const defs = useMemo(() => {
    if (!multi) return schemaFor(element.type);
    const distinct: ElementType[] = [];
    elements.forEach((e) => { if (distinct.indexOf(e.type) < 0) distinct.push(e.type); });
    return sharedDefs(distinct);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- typeKey is the identity of the types
  }, [multi, typeKey]);

  const typeLabel = (type: string) => (t.elementTypes as Record<string, string>)[type] || type;
  const edit = (updates: Partial<ReportElement>) => onUpdate(element.id, updates);

  const formats = element.conditionalFormats || [];
  const patchFormat = (idx: number, patch: Record<string, unknown>) => {
    const next = [...formats];
    next[idx] = { ...formats[idx], ...patch };
    edit({ conditionalFormats: next });
  };

  /** One edge of a format's borders: "none" removes the edge so the element's own one shows. */
  const patchFormatBorder = (idx: number, side: keyof Borders, change: BorderChange) => {
    const writes = bordersWrites(formats[idx].borders, side, change);
    if (writes.length === 0) return;
    let next = { borders: formats[idx].borders } as { borders?: Borders };
    writes.forEach((w) => { next = setPath(next, w.path, w.value); });
    patchFormat(idx, { borders: next.borders && Object.keys(next.borders).length > 0 ? next.borders : undefined });
  };
  const sideLabel: Record<keyof Borders, string> = {
    top: t.props.top, right: t.props.right, bottom: t.props.bottom, left: t.props.left,
  };

  /** Only these element types print `borders` (engine/pdf/index.ts), so only they get border rows. */
  const formatsCanBorder = element.type === "text" || element.type === "rectangle";

  const Editor = typeEditors[element.type];

  if (multi) {
    return (
      <div className="prop-sections">
        <SchemaSections elements={elements} ids={ids} defs={defs} onWrite={onWrite} onWriteEach={onWriteEach} />
      </div>
    );
  }

  return (
    <ExprProvider target={element} onUpdate={onUpdate}>
      <div className="prop-sections">
        <SchemaSections
          elements={elements}
          ids={ids}
          defs={defs}
          onWrite={onWrite}
          basicLead={(
            <PropRow label={t.props.type}>
              <span className="prop-type-badge">{typeLabel(element.type)}</span>
            </PropRow>
          )}
        />

        {Editor && <Editor element={element} onUpdate={onUpdate} />}

        {/* Each rule: a condition plus the background / font colour / borders applied when it holds. */}
        <PropSection title={t.props.conditionalFormat}>
          {formats.map((cf, idx) => (
            <div key={cf.id} className="conditional-format-item" style={formatItemStyle}>
              <PropRow label={t.props.condition}>
                <input type="text" className="prop-input" value={cf.condition} placeholder="{field} > 100"
                  onChange={(e) => patchFormat(idx, { condition: e.target.value })} />
              </PropRow>
              <PropRow label={t.props.bgColor}>
                <input type="color" className="prop-color" value={cf.backgroundColor || "#ff0000"}
                  onChange={(e) => patchFormat(idx, { backgroundColor: e.target.value })} />
              </PropRow>
              <PropRow label={t.props.fontColor}>
                <input type="color" className="prop-color" value={cf.font?.color || "#333333"}
                  onChange={(e) => patchFormat(idx, { font: { ...cf.font, color: e.target.value } })} />
              </PropRow>
              {formatsCanBorder && (["top", "bottom", "left", "right"] as const).map((side) => (
                <PropRow key={side} wide label={`${t.props.border} · ${sideLabel[side]}`}>
                  <BorderEdit
                    borderStyle={cf.borders?.[side]?.style}
                    color={cf.borders?.[side]?.color}
                    width={cf.borders?.[side]?.width}
                    onStyle={(st) => patchFormatBorder(idx, side, { style: st })}
                    onWidth={(w) => patchFormatBorder(idx, side, { width: w })}
                    onColor={(c) => patchFormatBorder(idx, side, { color: c })}
                  />
                </PropRow>
              ))}
              <button className="prop-btn" style={deleteBtnStyle}
                onClick={() => edit({ conditionalFormats: formats.filter((_, i) => i !== idx) })}>
                {t.props.delete}
              </button>
            </div>
          ))}
          <button className="prop-btn primary"
            onClick={() => edit({ conditionalFormats: [...formats, { id: crypto.randomUUID(), condition: "", backgroundColor: "#ff0000" }] })}>
            {t.props.addCondition}
          </button>
        </PropSection>
      </div>
    </ExprProvider>
  );
}
