/**
 * How tall a growing text box (autoSize text, autoGrow table cell) becomes.
 *
 * By default the layout estimates it (`measureTextHeight` in reportRenderer.ts): no fonts are
 * needed, so the browser preview and the frozen goldens use the estimate. A renderer that holds the
 * fonts it will draw with installs a real measurement for one synchronous call (`withTextHeight`):
 * report-render does, with `pdfTextHeight`, so a grown box is exactly as tall as the lines the PDF
 * draws in it instead of the estimate's (wider) guess.
 */
export interface TextHeightInput {
  text: string;
  /** Box width in px, padding included. */
  width: number;
  /** Font size in px. */
  size: number;
  family?: string;
  bold?: boolean;
  italic?: boolean;
  padding?: { left?: number; top?: number; right?: number; bottom?: number } | null;
  /** false: break only at hard newlines. */
  wordWrap: boolean;
}

/** Height in px the text needs, padding included. */
export type TextHeight = (t: TextHeightInput) => number;

let installed: TextHeight | undefined;

/** Run `fn` with `measure` deciding text heights (restored afterwards, also on a throw). */
export function withTextHeight<T>(measure: TextHeight, fn: () => T): T {
  const prev = installed;
  installed = measure;
  try {
    return fn();
  } finally {
    installed = prev;
  }
}

/** The measurement `withTextHeight` installed, if any. */
export function installedTextHeight(): TextHeight | undefined {
  return installed;
}
