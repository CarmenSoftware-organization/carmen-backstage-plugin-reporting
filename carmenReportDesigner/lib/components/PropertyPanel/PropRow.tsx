/**
 * One labeled property. With `bind`, a ƒ button lets the user replace the
 * value by an expression stored in the target's `expressions` map.
 */
import { useContext, useId, useState, type ReactNode } from "react";
import { useT } from "../../i18n";
import { ExprContext, ExprPrefixContext } from "./exprContext";

export interface PropRowProps {
  label: string;
  /** Longer explanation, shown as a tooltip on the label. */
  help?: string;
  bind?: string;
  /** Label on its own line, editor spans the row. */
  wide?: boolean;
  children?: ReactNode;
}

export function PropRow({ label, help, bind, wide, children }: PropRowProps) {
  const t = useT();
  const helpId = useId();
  const labelId = useId();
  const ctx = useContext(ExprContext);
  const prefix = useContext(ExprPrefixContext);
  const path = bind ? prefix + bind : undefined;
  const expr = path && ctx ? ctx.target.expressions?.[path] : undefined;
  const [opening, setOpening] = useState(false);
  const exprShown = expr !== undefined || opening;
  const bindable = !!(bind && ctx);

  const writeExpr = (value: string | undefined) => {
    if (!path || !ctx) return;
    const next = { ...(ctx.target.expressions ?? {}) };
    if (value === undefined) delete next[path];
    else next[path] = value;
    ctx.onUpdate(ctx.target.id, { expressions: Object.keys(next).length ? next : undefined });
  };

  const dropExpr = () => {
    setOpening(false);
    writeExpr(undefined);
  };

  return (
    <>
      <div className={`prop-row${expr ? " is-bound" : ""}${wide ? " is-wide" : ""}${bindable ? "" : " no-bind"}`}>
        <label id={labelId} className="prop-label" title={help}>{label}</label>
        <div className="prop-value" role="group" aria-labelledby={labelId} aria-describedby={help ? helpId : undefined}>{children}</div>
        {help && <span id={helpId} className="prop-sr-only">{help}</span>}
        {bindable && (
          <button
            type="button"
            className={`prop-expr-btn${exprShown ? " active" : ""}`}
            title={t.props.bindExpression}
            aria-label={`${t.props.bindExpression}: ${label}`}
            aria-pressed={exprShown}
            onClick={() => (exprShown ? dropExpr() : setOpening(true))}
          >
            ƒ
          </button>
        )}
      </div>
      {bindable && exprShown && (
        <div className="prop-expr-row">
          <input
            autoFocus={expr === undefined}
            type="text"
            className="prop-input prop-expr-input"
            value={expr ?? ""}
            placeholder={t.props.exprPlaceholder}
            aria-label={`${t.props.bindExpression}: ${label}`}
            spellCheck={false}
            onChange={(e) => writeExpr(e.target.value)}
          />
          <button
            type="button"
            className="prop-expr-clear"
            title={t.props.removeExpression}
            aria-label={t.props.removeExpression}
            onClick={dropExpr}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
