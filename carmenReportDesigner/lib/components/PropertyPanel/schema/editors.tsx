/**
 * Editors for schema-driven property rows. `renderEditor` picks the control
 * from `def.editor`; it owns the "optional ⇔ default" rule so schemas only
 * declare `default` + `optional`.
 */
import { useRef, useState, type ReactNode } from "react";
import { useT } from "../../../i18n";
import { useDesignerStore } from "../../../store";
import type { BandType, Borders } from "../../../../types";
import { FONT_FAMILIES, canonicalFamily } from "../../../../engine/fontFamilies";
import { LengthInput } from "../LengthInput";
import { BorderEdit } from "../BorderEdit";
import { bordersWrites } from "./borders";
import { PropSwitch } from "../PropSwitch";
import { TextEditorDialog } from "../TextEditorDialog";
import { Segmented } from "../Segmented";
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
}

/**
 * `onWrite(value)` writes to `def.key`; `onWrite(value, path)` writes to another
 * path (used by `padding`, which writes `padding.top` etc. as separate writes).
 */
export type EditorWrite = (value: unknown, path?: string) => void;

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
  value, min, max, step, optional, disabled, ariaLabel, onCommit,
}: {
  value: number | undefined; min?: number; max?: number; step?: number; optional?: boolean;
  disabled?: boolean; ariaLabel?: string; onCommit: (v: number | undefined) => void;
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
      disabled={disabled} aria-label={ariaLabel}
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
  def, value, onWrite, ctx,
}: { def: PropDef<T>; value: unknown; onWrite: EditorWrite; ctx: EditorCtx }) {
  const t = useT();
  const [dialogOpen, setDialogOpen] = useState(false);
  const shown = def.optional && value === undefined ? def.default : value;
  // optional: picking the default removes the key again.
  // An optional text/field cleared to "" is stored absent (never as an empty string).
  const write: EditorWrite = (v, path) =>
    onWrite(def.optional && (v === def.default || (v === "" && def.default === undefined)) ? undefined : v, path);
  const clamp = (n: number) =>
    Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, n));
  const labelOf = (l: string) => {
    const v = (t.props as Record<string, unknown>)[l];
    return typeof v === "string" ? v : l;
  };

  // Sub-path writes go straight to onWrite: the optional ⇔ default rule is for scalar values.
  const emitBorders = (cur: Borders | undefined, s: keyof Borders, change: Parameters<typeof bordersWrites>[2]) =>
    bordersWrites(cur, s, change).forEach((w) => onWrite(w.value, w.path.replace(/^borders/, def.key)));

  switch (def.editor) {
    case "text":
      return (
        <>
          <input type="text" className="prop-input" value={String(shown ?? "")}
            onChange={(e) => write(e.target.value)} />
          <UnitSuffix unit={def.unit} />
        </>
      );
    case "textarea":
      return (
        <>
          <textarea className="prop-textarea" rows={3} value={String(shown ?? "")} placeholder="{fieldName}"
            onChange={(e) => write(e.target.value)} />
          <button type="button" className="prop-edit-btn" title={t.props.editText} aria-label={t.props.editText}
            onClick={() => setDialogOpen(true)}>…</button>
          {dialogOpen && (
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
            optional={!!def.optional} onCommit={(n) => write(n)}
          />
          <UnitSuffix unit={def.unit} />
        </>
      );
    case "length":
      return (
        <>
          <LengthInput value={Number(shown ?? 0)} onChange={(px) => write(clamp(px))} />
          <UnitSuffix unit={def.unit ?? "ruler"} />
        </>
      );
    case "color": {
      // The native picker has no "transparent"; show it as white (the stored value stays until the user picks).
      const c = typeof shown === "string" && /^#[0-9a-fA-F]{6}$/.test(shown) ? shown
        : shown === "transparent" ? "#ffffff" : "#000000";
      return <input type="color" className="prop-color" value={c} onChange={(e) => write(e.target.value)} />;
    }
    case "switch":
      return <PropSwitch checked={!!shown} onChange={(v) => write(v)} />;
    case "select":
      return (
        <select className="prop-select" value={String(shown ?? "")} onChange={(e) => write(e.target.value)}>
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
          onPick={(v) => write(v)}
        />
      );
    case "field": {
      const listId = `prop-fields-${def.key}`;
      return (
        <>
          <input type="text" className="prop-input" list={listId} value={String(shown ?? "")}
            onChange={(e) => write(e.target.value)} />
          <datalist id={listId}>
            {ctx.fields.map((f) => <option key={f} value={f} />)}
          </datalist>
        </>
      );
    }
    case "fontFamily":
      return (
        <select className="prop-select" value={canonicalFamily(typeof shown === "string" ? shown : undefined)}
          onChange={(e) => write(e.target.value)}>
          {FONT_FAMILIES.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
        </select>
      );
    case "bandTypes": {
      const sel = Array.isArray(shown) ? (shown as BandType[]) : [];
      return (
        <div className="prop-checklist">
          {ALL_BAND_TYPES.map((b) => (
            <label key={b}>
              <input type="checkbox" checked={sel.indexOf(b) >= 0}
                onChange={(e) => {
                  const next = ALL_BAND_TYPES.filter((x) => (x === b ? e.target.checked : sel.indexOf(x) >= 0));
                  write(next.length ? next : undefined);
                }} />
              {t.bands[b]}
            </label>
          ))}
        </div>
      );
    }
    case "padding": {
      const pad = (shown && typeof shown === "object" ? shown : {}) as Record<string, unknown>;
      const side = (s: (typeof PADDING_SIDES)[number]) => ({
        top: t.props.top, right: t.props.right, bottom: t.props.bottom, left: t.props.left,
      })[s];
      return (
        <div className="prop-padding-grid">
          {/* 2 x 2: Top/Right, Bottom/Left */}
          {(["top", "right", "bottom", "left"] as const).map((s) => (
            <label key={s} className="prop-pad-cell">
              <span className="prop-unit">{side(s)}</span>
              <LengthInput value={Number(pad[s] ?? 0)} onChange={(px) => onWrite(clamp(px), `${def.key}.${s}`)} />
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
      return (
        <div className="prop-border-list">
          {PADDING_SIDES.map((s) => (
            <label key={s} className="prop-border-side">
              <span className="prop-unit">{sideLabel[s]}</span>
              <BorderEdit
                borderStyle={borders?.[s]?.style} color={borders?.[s]?.color} width={borders?.[s]?.width}
                onStyle={(st) => emitBorders(borders, s, { style: st })}
                onWidth={(w) => emitBorders(borders, s, { width: w })}
                onColor={(c) => emitBorders(borders, s, { color: c })}
              />
            </label>
          ))}
        </div>
      );
    }
    default:
      return null;
  }
}

export function renderEditor<T>(
  def: PropDef<T>, value: unknown, onWrite: EditorWrite, ctx: EditorCtx,
): ReactNode {
  return <Editor def={def} value={value} onWrite={onWrite} ctx={ctx} />;
}
