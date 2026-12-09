/**
 * Renders a list of `PropDef`s as collapsible sections of rows (one section
 * per `SectionId`, in `SECTION_ORDER`). Edits go out as `PathWrite`s.
 */
import { useMemo, type ReactNode } from "react";
import { useT } from "../../../i18n";
import { useDesignerStore } from "../../../store";
import type { PathWrite } from "../../../../utils/pathWrite";
import { PropRow } from "../PropRow";
import { PropSection } from "../PropSection";
import { renderEditor, type EditorCtx } from "./editors";
import { valueOf } from "./multi";
import { SECTION_ORDER, type PropDef, type SectionId } from "./types";

export interface SchemaSectionsProps<T extends object> {
  elements: T[];
  ids: string[];
  defs: PropDef<T>[];
  /** Same writes to every id in `ids` (one undo step). */
  onWrite: (ids: string[], writes: PathWrite[], discrete?: boolean) => void;
  /** Different writes per element, applied as one undo step (multi-select only). */
  onWriteEach?: (groups: { ids: string[]; writes: PathWrite[] }[], discrete?: boolean) => void;
  /** Rendered as the first row of the Basic section. */
  basicLead?: ReactNode;
}

export function SchemaSections<T extends object>({ elements, ids, defs, onWrite, onWriteEach, basicLead }: SchemaSectionsProps<T>) {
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

  const multi = elements.length > 1;
  const ctx: EditorCtx = multi
    ? {
      fields, elements,
      each: (build, discrete) => (onWriteEach
        ? onWriteEach(elements.map((el, i) => ({ ids: [ids[i]], writes: build(el) })), discrete)
        : elements.forEach((el, i) => onWrite([ids[i]], build(el), discrete))),
    }
    : { fields };

  return (
    <>
      {SECTION_ORDER.map((sec) => {
        const rows = defs.filter((d) => d.section === sec && elements.every((e) => !d.showIf || d.showIf(e)));
        const lead = sec === "basic" ? basicLead : undefined;
        if (rows.length === 0 && !lead) return null;
        return (
          <PropSection key={sec} id={"el:" + sec} title={titles[sec]}>
            {lead}
            {rows.map((d) => {
              const v = valueOf(elements, d.key);
              const label = t.props[d.label];
              const help = t.props[d.help];
              return (
                <PropRow key={d.key} label={label} help={help} bind={d.bind && !multi ? d.key : undefined} wide={d.wide}>
                  {renderEditor(
                    d,
                    v.value,
                    (value, path, discrete) => onWrite(ids, [{ path: path ?? d.key, value }], discrete),
                    ctx,
                    v.mixed,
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
