/** Style dropdown + width + colour swatch for one border edge. Width/colour are disabled while the edge is absent. */
import type { BorderStyle } from "../../../types";
import { useT } from "../../i18n";

const BORDER_STYLES: BorderStyle[] = ["none", "solid", "dashed", "dotted"];

export interface BorderEditProps {
  /** `borderStyle` instead of `style` (reserved-looking name, mirrors the Vue prop). */
  borderStyle: BorderStyle | undefined;
  color: string | undefined;
  width?: number;
  onWidth?: (w: number) => void;
  onStyle?: (s: BorderStyle) => void;
  onColor?: (c: string) => void;
}

export function BorderEdit({ borderStyle, color, width, onStyle, onWidth, onColor }: BorderEditProps) {
  const t = useT();
  const names: Record<BorderStyle, string> = {
    none: t.props.none,
    solid: t.props.solid,
    dashed: t.props.dashed,
    dotted: t.props.dotted,
  };
  const absent = !borderStyle || borderStyle === "none";
  return (
    <div className="border-config">
      <select className="prop-select-sm" value={borderStyle || "none"} onChange={(e) => onStyle?.(e.target.value as BorderStyle)}>
        {BORDER_STYLES.map((s) => (
          <option key={s} value={s}>
            {names[s]}
          </option>
        ))}
      </select>
      {onWidth && (
        <input type="number" className="prop-input-sm" min={0} step={1} disabled={absent} title={t.props.borderWidth}
          value={absent ? "" : String(width ?? 1)}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (Number.isFinite(n) && n >= 0) onWidth(n);
          }} />
      )}
      <input type="color" className="prop-color-sm" disabled={absent} value={color || "#000000"} onChange={(e) => onColor?.(e.target.value)} />
    </div>
  );
}
