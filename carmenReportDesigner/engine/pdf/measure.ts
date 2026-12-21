/**
 * Text heights for the layout, measured the way `renderPdf` will draw the text: the same face
 * resolution and Sarabun fallback (FontBook), the same advance widths, the same line breaks
 * (`wrapLines`), lines `LINE_HEIGHT` font sizes apart, and padding read as the painter reads it
 * (`pad`: a 0 side takes the painter's default).
 */
import { jsPDF } from "jspdf";
import type { TextHeight } from "../textMeasure";
import { FontBook } from "./fonts";
import type { PdfAssets } from "./index";
import { pad } from "./table";
import { LINE_HEIGHT, wrapLines } from "./text";

export function pdfTextHeight(assets: Pick<PdfAssets, "fonts" | "families">): TextHeight {
  // a scratch document: fonts are registered with it for measuring only, nothing is written
  const book = new FontBook(new jsPDF({ unit: "px", hotfixes: ["px_scaling"] }), assets.fonts, assets.families);
  return ({ text, width, size, family, bold, italic, padding, wordWrap }) => {
    const [l, t, r, b] = pad(padding);
    const innerW = width - l - r;
    const font = book.resolve(family || "", bold === true, italic === true);
    const lines = text === "" ? 1 : wrapLines((s) => book.width(font, s, size), text, innerW, wordWrap && innerW > 0).length;
    return Math.ceil(lines * size * LINE_HEIGHT + t + b);
  };
}
