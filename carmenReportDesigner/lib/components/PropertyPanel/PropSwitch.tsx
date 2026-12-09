/** On/off slider. `mixed` shows the indeterminate state (several elements differ). */
export interface PropSwitchProps {
  checked: boolean;
  mixed?: boolean;
  onChange?: (v: boolean) => void;
}

export function PropSwitch({ checked, mixed, onChange }: PropSwitchProps) {
  return (
    <label className="prop-switch">
      <input type="checkbox" checked={checked && !mixed} aria-checked={mixed ? "mixed" : undefined}
        onChange={(e) => onChange?.(e.target.checked)} />
      <span className="switch-slider" style={mixed ? { opacity: 0.5 } : undefined} />
    </label>
  );
}
