/**
 * Editors for schema-driven property rows. `renderEditor` picks the control
 * from `def.editor`; it owns the "optional ⇔ default" rule so schemas only
 * declare `default` + `optional`.
 */
import { useRef, useState, type ReactNode } from "react";
import { useT } from "../../../i18n";
import { useDesignerStore } from "../../../store";
import type { BandType, BorderStyle, Borders } from "../../../../types";
import { getPath, type PathWrite } from "../../../../utils/pathWrite";
import { FONT_FAMILIES, canonicalFamily } from "../../../../engine/fontFamilies";
import { LengthInput } from "../LengthInput";
import { BorderEdit } from "../BorderEdit";
import { bordersWrites } from "./borders";
import { PropSwitch } from "../PropSwitch";
import { TextEditorDialog } from "../TextEditorDialog";
import { Segmented } from "../Segmented";
import { valueOf } from "./multi";
import type { PropDef, Unit } from "./types";

/** Every member of the `BandType` union (the compiler rejects a missing one). */
const BAND_TYPES: Record<BandType, true> = {
  reportHeader: true, reportFooter: true, pageHeader: true, pageFooter: true,
  groupHeader: true, groupFooter: true, data: true, detail: true, title: true,
};
const ALL_BAND_TYPES = Object.keys(BAND_TYPES) as BandType[];

const PADDING_SIDES = ["top", "right", "bottom", "left"] as const;

export interface EditorCtx {
  /** Field names of every data source in the report. */
  fields: string[];
  /** Multi-select: the selected elements (for per-side / per-type mixed state). */
  elements?: object[];
  /** Multi-select: one write per element, applied in a single undo step. */
  each?: (build: (el: object) => PathWrite[], discrete?: boolean) => void;
}

/**
 * `onWrite(value)` writes to `def.key`; `onWrite(value, path)` writes to another
 * path (used by `padding`, which writes `padding.top` etc. as separate writes).
 */
export type EditorWrite = (value: unknown, path?: string, discrete?: boolean) => void;

function UnitSuffix({ unit }: { unit?: Unit }) {
  const ruler = useDesignerStore((s) => s.rulerUnit);
  if (!unit) return null;
  const text = unit === "ruler" ? ruler : unit === "deg" ? "°" : unit === "pct" ? "%" : unit;
  return <span className="prop-unit-suffix">{text}</span>;
}

/**
 * Number field with draft text: shows what is typed while focused, commits every
 * valid parse unclamped, and clamps on blur / Enter. Empty on blur: an optional
 * def writes `undefined`, a required one restores the previous value.
 */
export function NumberInput({
  value, min, max, step, optional, disabled, ariaLabel, mixed, onCommit,
}: {
  value: number | undefined; min?: number; max?: number; step?: number; optional?: boolean;
  disabled?: boolean; ariaLabel?: string; mixed?: boolean; onCommit: (v: number | undefined) => void;
}) {
  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
  const [typed, setTyped] = useState<string | null>(null);
  const focusText = useRef("");
  const shown = typed ?? (value === undefined || value === null ? "" : String(value));
  const finish = () => {
    const text = typed ?? "";
    setTyped(null);
    // Focus + leave without editing must write nothing (the stored value may be out of range).
    if (text === focusText.current) return;
    const n = parseFloat(text);
    if (text.trim() === "" || !Number.isFinite(n)) {
      if (text.trim() === "" && optional && value !== undefined) onCommit(undefined);
      return;
    }
    const c = clamp(n);
    if (c !== n || c !== value) onCommit(c);
  };
  return (
    <input type="number" className="prop-input-sm" value={shown} min={min} max={max} step={step}
      disabled={disabled} aria-label={ariaLabel} placeholder={mixed ? "—" : undefined}
      onFocus={() => {
        const text = value === undefined || value === null ? "" : String(value);
        focusText.current = text;
        setTyped(text);
      }}
      onChange={(e) => {
        setTyped(e.target.value);
        const n = parseFloat(e.target.value);
        if (Number.isFinite(n)) onCommit(n);
      }}
      onBlur={finish}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
  );
}

function Editor<T>({
  def, value, onWrite, ctx, mixed,
}: { def: PropDef<T>; value: unknown; onWrite: EditorWrite; ctx: EditorCtx; mixed: boolean }) {
  const t = useT();
  const [dialogOpen, setDialogOpen] = useState(false);
  const shown = mixed ? undefined : def.optional && value === undefined ? def.default : value;
  const dash = mixed ? "—" : undefined;
  // optional: picking the default removes the key again.
  // An optional text/field cleared to "" is stored absent (never as an empty string).
  const write: EditorWrite = (v, path, discrete) =>
    onWrite(def.optional && (v === def.default || (v === "" && def.default === undefined)) ? undefined : v, path, discrete);
  /** Switch / select / segmented / checkbox picks: always their own undo step. */
  const writeDiscrete = (v: unknown) => write(v, undefined, true);
  const clamp = (n: number) =>
    Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, n));
  const labelOf = (l: string) => {
    const v = (t.props as Record<string, unknown>)[l];
    return typeof v === "string" ? v : l;
  };

  // Sub-path writes go straight to onWrite: the optional ⇔ default rule is for scalar values.
  // Several elements: each gets the writes for its own edge, applied as one undo step.
  const emitBorders = (cur: Borders | undefined, s: keyof Borders, change: Parameters<typeof bordersWrites>[2], discrete = false) => {
    const rekey = (ws: PathWrite[]) => ws.map((w) => ({ path: w.path.replace(/^borders/, def.key), value: w.value }));
    if (ctx.each) ctx.each((el) => rekey(bordersWrites((getPath(el, def.key) as Borders | undefined), s, change)), discrete);
    else bordersWrites(cur, s, change).forEach((w) => onWrite(w.value, w.path.replace(/^borders/, def.key), discrete));
  };

  switch (def.editor) {
    case "text":
      return (
        <>
          <input type="text" className="prop-input" value={String(shown ?? "")} placeholder={dash}
            onChange={(e) => write(e.target.value)} />
          <UnitSuffix unit={def.unit} />
        </>
      );
    case "textarea":
      return (
        <>
          <textarea className="prop-textarea" rows={3} value={String(shown ?? "")} placeholder={dash ?? "{fieldName}"}
            onChange={(e) => write(e.target.value)} />
          {!mixed && (
            <button type="button" className="prop-edit-btn" title={t.props.editText} aria-label={t.props.editText}
              onClick={() => setDialogOpen(true)}>…</button>
          )}
          {dialogOpen && !mixed && (
            <TextEditorDialog open onOpenChange={setDialogOpen} value={String(shown ?? "")}
              onSave={(v) => write(v)} />
          )}
        </>
      );
    case "number":
      return (
        <>
          <NumberInput
            value={typeof shown === "number" ? shown : undefined} min={def.min} max={def.max} step={def.step}
            optional={!!def.optional} mixed={mixed} onCommit={(n) => write(n)}
          />
          <UnitSuffix unit={def.unit} />
        </>
      );
    case "length":
      return (
        <>
          <LengthInput value={Number(shown ?? 0)} mixed={mixed} onChange={(px) => write(clamp(px))} />
          <UnitSuffix unit={def.unit ?? "ruler"} />
        </>
      );
    case "color": {
      // The native picker has no "transparent"; show it as white (the stored value stays until the user picks).
      // Mixed: seed #000001 (looks black) so picking black still fires a change.
      const c = typeof shown === "string" && /^#[0-9a-fA-F]{6}$/.test(shown) ? shown
        : shown === "transparent" ? "#ffffff" : mixed ? "#000001" : "#000000";
      return (
        <input type="color" className="prop-color" value={c} onChange={(e) => write(e.target.value)}
          title={mixed ? t.props.mixed : undefined} style={mixed ? { opacity: 0.35 } : undefined} />
      );
    }
    case "switch":
      return <PropSwitch checked={!!shown} mixed={mixed} onChange={(v) => writeDiscrete(v)} />;
    case "select":
      return (
        <select className="prop-select" value={mixed ? "__mixed__" : String(shown ?? "")} onChange={(e) => writeDiscrete(e.target.value)}>
          {mixed && <option value="__mixed__" disabled>—</option>}
          {/* a stored value outside the list stays selectable so opening the panel never rewrites it */}
          {typeof shown === "string" && shown !== "" && !(def.options ?? []).some((o) => o.value === shown) && (
            <option value={shown}>{shown}</option>
          )}
          {(def.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>{labelOf(o.label)}</option>
          ))}
        </select>
      );
    case "segmented":
      return (
        <Segmented
          options={(def.options ?? []).map((o) => ({ value: o.value, label: labelOf(o.label) }))}
          value={shown === undefined ? undefined : String(shown)}
          onPick={(v) => writeDiscrete(v)}
        />
      );
    case "field": {
      const listId = `prop-fields-${def.key}`;
      return (
        <>
          <input type="text" className="prop-input" list={listId} value={String(shown ?? "")} placeholder={dash}
            onChange={(e) => write(e.target.value)} />
          <datalist id={listId}>
            {ctx.fields.map((f) => <option key={f} value={f} />)}
          </datalist>
        </>
      );
    }
    case "fontFamily":
      return (
        <select className="prop-select"
          value={mixed ? "__mixed__" : canonicalFamily(typeof shown === "string" ? shown : undefined)}
          onChange={(e) => writeDiscrete(e.target.value)}>
          {mixed && <option value="__mixed__" disabled>—</option>}
          {FONT_FAMILIES.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
        </select>
      );
    case "bandTypes": {
      const els = ctx.elements;
      const sel = Array.isArray(shown) ? (shown as BandType[]) : [];
      const listOf = (el: object) => {
        const v = getPath(el, def.key);
        return Array.isArray(v) ? (v as BandType[]) : [];
      };
      return (
        <div className="prop-checklist">
          {ALL_BAND_TYPES.map((b) => {
            const n = els ? els.filter((e) => listOf(e).indexOf(b) >= 0).length : sel.indexOf(b) >= 0 ? 1 : 0;
            const total = els ? els.length : 1;
            return (
              <label key={b}>
                <input type="checkbox" checked={n === total} aria-checked={n > 0 && n < total ? "mixed" : undefined}
                  ref={(node) => { if (node) node.indeterminate = n > 0 && n < total; }}
                  onChange={(e) => {
                    const on = e.target.checked;
                    const pick = (cur: BandType[]) => {
                      const next = ALL_BAND_TYPES.filter((x) => (x === b ? on : cur.indexOf(x) >= 0));
                      return next.length ? next : undefined;
                    };
                    if (ctx.each) ctx.each((el) => [{ path: def.key, value: pick(listOf(el)) }], true);
                    else writeDiscrete(pick(sel));
                  }} />
                {t.bands[b]}
              </label>
            );
          })}
        </div>
      );
    }
    case "padding": {
      const own = (shown && typeof shown === "object" ? shown : {}) as Record<string, unknown>;
      // Several elements: read each side across the selection (the whole object differs if any side does).
      const sideVal = (s: string) => (ctx.elements ? valueOf(ctx.elements, `${def.key}.${s}`) : { value: own[s], mixed: false });
      const side = (s: (typeof PADDING_SIDES)[number]) => ({
        top: t.props.top, right: t.props.right, bottom: t.props.bottom, left: t.props.left,
      })[s];
      return (
        <div className="prop-padding-grid">
          {/* 2 x 2: Top/Right, Bottom/Left */}
          {(["top", "right", "bottom", "left"] as const).map((s) => (
            <label key={s} className="prop-pad-cell">
              <span className="prop-unit">{side(s)}</span>
              <LengthInput value={Number(sideVal(s).value ?? 0)} mixed={sideVal(s).mixed} onChange={(px) => onWrite(clamp(px), `${def.key}.${s}`)} />
              <UnitSuffix unit="ruler" />
            </label>
          ))}
        </div>
      );
    }
    case "borders": {
      const borders = (shown && typeof shown === "object" ? shown : undefined) as Borders | undefined;
      const sideLabel = {
        top: t.props.top, right: t.props.right, bottom: t.props.bottom, left: t.props.left,
      };
      // Several elements: read each edge field across the selection instead of one `borders` object.
      const field = <K extends "style" | "width" | "color">(s: keyof Borders, k: K) => {
        if (!ctx.elements) return { value: borders?.[s]?.[k], mixed: false };
        return valueOf(ctx.elements, `${def.key}.${s}.${k}`);
      };
      return (
        <div className="prop-border-list">
          {PADDING_SIDES.map((s) => {
            const st = field(s, "style"), w = field(s, "width"), c = field(s, "color");
            return (
              <label key={s} className="prop-border-side">
                <span className="prop-unit">{sideLabel[s]}</span>
                <BorderEdit
                  borderStyle={st.value as BorderStyle | undefined}
                  color={c.value as string | undefined} width={w.value as number | undefined}
                  mixed={{ style: st.mixed, width: w.mixed, color: c.mixed }}
                  onStyle={(x) => emitBorders(borders, s, { style: x }, true)}
                  onWidth={(n) => emitBorders(borders, s, { width: n })}
                  onColor={(col) => emitBorders(borders, s, { color: col })}
                />
              </label>
            );
          })}
        </div>
      );
    }
    default:
      return null;
  }
}

export function renderEditor<T>(
  def: PropDef<T>, value: unknown, onWrite: EditorWrite, ctx: EditorCtx, mixed = false,
): ReactNode {
  return <Editor def={def} value={value} onWrite={onWrite} ctx={ctx} mixed={mixed} />;
}
