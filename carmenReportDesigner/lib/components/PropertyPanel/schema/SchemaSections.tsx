/**
 * Renders a list of `PropDef`s as collapsible sections of rows (one section
 * per `SectionId`, in `SECTION_ORDER`). Edits go out as `PathWrite`s.
 */
import { useMemo, type ReactNode } from "react";
import { useT } from "../../../i18n";
import { useDesignerStore } from "../../../store";
import { getPath, type PathWrite } from "../../../../utils/pathWrite";
import { PropRow } from "../PropRow";
import { PropSection } from "../PropSection";
import { renderEditor } from "./editors";
import { SECTION_ORDER, type PropDef, type SectionId } from "./types";

export interface SchemaSectionsProps<T extends object> {
  element: T;
  defs: PropDef<T>[];
  onWrite: (writes: PathWrite[]) => void;
  /** Rendered as the first row of the Basic section. */
  basicLead?: ReactNode;
}

export function SchemaSections<T extends object>({ element, defs, onWrite, basicLead }: SchemaSectionsProps<T>) {
  const t = useT();
  const sources = useDesignerStore((s) => s.report.dataSources);
  const fields = useMemo(() => {
    const seen: Record<string, true> = {};
    const out: string[] = [];
    sources.forEach((ds) => (ds.fields ?? []).forEach((f) => {
      if (!seen[f.name]) { seen[f.name] = true; out.push(f.name); }
    }));
    return out;
  }, [sources]);

  const titles: Record<SectionId, string> = {
    basic: t.props.basic, layout: t.props.sectionLayout, text: t.props.sectionText, font: t.props.font,
    appearance: t.props.sectionAppearance, border: t.props.border, padding: t.props.padding,
    data: t.props.sectionData, behavior: t.props.sectionBehavior,
  };

  return (
    <>
      {SECTION_ORDER.map((sec) => {
        const rows = defs.filter((d) => d.section === sec && (!d.showIf || d.showIf(element)));
        const lead = sec === "basic" ? basicLead : undefined;
        if (rows.length === 0 && !lead) return null;
        return (
          <PropSection key={sec} title={titles[sec]}>
            {lead}
            {rows.map((d) => {
              const label = t.props[d.label];
              const help = t.props[d.help];
              return (
                <PropRow key={d.key} label={label} help={help} bind={d.bind ? d.key : undefined} wide={d.wide}>
                  {renderEditor(
                    d,
                    getPath(element, d.key),
                    (value, path) => onWrite([{ path: path ?? d.key, value }]),
                    { fields },
                  )}
                </PropRow>
              );
            })}
          </PropSection>
        );
      })}
    </>
  );
}
