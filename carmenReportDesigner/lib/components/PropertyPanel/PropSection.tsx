/** Collapsible category with a disclosure arrow. */
import { useContext, useState, type ReactNode } from "react";
import { useDesignerStore } from "../../store";
import { ForceOpenContext } from "./exprContext";

export interface PropSectionProps {
  title: string;
  /** Stable id: open state then lives in the designer store and survives selection changes. */
  id?: string;
  defaultOpen?: boolean;
  children?: ReactNode;
}

export function PropSection({ title, id, defaultOpen = true, children }: PropSectionProps) {
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const storedOpen = useDesignerStore((s) => (id ? s.propSectionOpen[id] : undefined));
  const setStored = useDesignerStore((s) => s.setPropSectionOpen);
  const open = id ? (storedOpen ?? defaultOpen) : localOpen;
  const toggle = () => (id ? setStored(id, !open) : setLocalOpen((o) => !o));
  const forceOpen = useContext(ForceOpenContext);
  const shown = open || forceOpen;
  return (
    <div className="prop-section">
      <div className="prop-section-header" onClick={toggle}>
        <span className="prop-section-arrow">{open ? "▾" : "▸"}</span> {title}
      </div>
      {shown && <div className="prop-section-body">{children}</div>}
    </div>
  );
}
