/** Style dropdown + width + colour swatch for one border edge. Width/colour are disabled while the edge is absent. */
import type { BorderStyle } from "../../../types";
import { useT } from "../../i18n";
import { NumberInput } from "./schema/editors";

const BORDER_STYLES: BorderStyle[] = ["none", "solid", "dashed", "dotted"];

export interface BorderEditProps {
  /** `borderStyle` instead of `style` (reserved-looking name, mirrors the Vue prop). */
  borderStyle: BorderStyle | undefined;
  color: string | undefined;
  width?: number;
  onWidth?: (w: number) => void;
  onStyle?: (s: BorderStyle) => void;
  onColor?: (c: string) => void;
  /** Several elements differ on this field. */
  mixed?: { style?: boolean; width?: boolean; color?: boolean };
}

export function BorderEdit({ borderStyle, color, width, onStyle, onWidth, onColor, mixed }: BorderEditProps) {
  const t = useT();
  const names: Record<BorderStyle, string> = {
    none: t.props.none,
    solid: t.props.solid,
    dashed: t.props.dashed,
    dotted: t.props.dotted,
  };
  const absent = !mixed?.style && (!borderStyle || borderStyle === "none");
  return (
    <div className="border-config">
      <select className="prop-select-sm" aria-label={t.props.border} value={mixed?.style ? "__mixed__" : borderStyle || "none"} onChange={(e) => onStyle?.(e.target.value as BorderStyle)}>
        {mixed?.style && <option value="__mixed__" disabled>—</option>}
        {BORDER_STYLES.map((s) => (
          <option key={s} value={s}>
            {names[s]}
          </option>
        ))}
      </select>
      {onWidth && (
        <NumberInput min={0} step={1} disabled={absent} ariaLabel={t.props.borderWidth}
          value={absent || mixed?.width ? undefined : width ?? 1} mixed={mixed?.width}
          onCommit={(n) => { if (n !== undefined && n >= 0) onWidth(n); }} />
      )}
      <input type="color" className="prop-color-sm" disabled={absent} value={color || (mixed?.color ? "#000001" : "#000000")}
        title={mixed?.color ? t.props.mixed : undefined} style={mixed?.color ? { opacity: 0.35 } : undefined} onChange={(e) => onColor?.(e.target.value)} />
    </div>
  );
}
