/**
 * Two things baked into a converted template for prints that have a record behind them: a small QR
 * code in the free top-right of the header (`[Report.QrLink]`) and a revision stamp beside "Print On"
 * (`[Report.Revision]`). Both are plain elements; nothing existing moves or grows. Geometry mirrors
 * micro-report `service/template_qr_link.go` (`injectQrLink`, `freeQrSpot`, `bandInk`).
 * DOM-free, ES5-safe.
 */
import { REPORT_QR_LINK, REPORT_REVISION } from "../../engine/params";
import type { Band, Borders, Report } from "../../types";
import { addPlainText, addQrCode } from "./elements";
import { issue, type ConvCtx } from "./ctx";
import { estimateWidth, PAD, textSpan } from "./printHeader";
import { ptToPx } from "./style";

type Obj = Record<string, any>;

const QR_NAME = "QrLink";
const QR_SIZE = 44;
const QR_GAP = 3;
const QR_TOP = 2;
const REV_NAME = "TxtRevision";
const REV_COLOR = "#808080";
const REV_GAP = 12;
const REV_MIN_WIDTH = 110;
const PRINT_ON = "=Concat('Print On ', Format(Today(), 'M/d/yyyy'))";
/** Widest thing the Print-On formula prints, for measuring where its text ends. */
const PRINT_ON_SAMPLE = "Print On 00/00/0000";
/**
 * micro-report stamps a FastReport print as "Print On [Date]   Rev. …": three spaces after the date, in the
 * same text. The stamp here is its own element, so it goes where that text would put it: after the widest date,
 * "12/21/2026" (all digits are one width in these fonts), plus three spaces.
 */
const REV_SPACES = 3;
/** Regular-weight advance widths in em of PRINT_ON_SAMPLE and of a space, measured from public/report-designer/fonts. */
const PRINT_ON_EM: Record<string, { text: number; space: number }> = {
  "Sarabun": { text: 9.02, space: 0.243 },
  "Liberation Sans": { text: 8.9507, space: 0.2778 },
  "Liberation Serif": { text: 8.2227, space: 0.25 },
  "Liberation Mono": { text: 11.4019, space: 0.6001 },
};

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface BandInk {
  ink: Rect[];
  /** Lightly filled (or unfilled) framed boxes: the code may sit inside one. */
  frames: Rect[];
}

/** Light enough for a QR code to print on. A colour that can't be read counts as dark. */
function isLightColor(c: string | undefined): boolean {
  if (c === undefined || c === "" || c === "transparent" || c === "white") return true;
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    const v = parseInt(h, 16);
    return 0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) >= 200;
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
  if (m) {
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return true;
    return 0.299 * parseFloat(m[1]) + 0.587 * parseFloat(m[2]) + 0.114 * parseFloat(m[3]) >= 200;
  }
  return false;
}

function boxOf(el: Obj): Rect {
  return { left: el.x, top: el.y, right: el.x + el.width, bottom: el.y + el.height };
}

function bordersInk(b: Borders | undefined, box: Rect, out: Rect[]): boolean {
  let any = false;
  const on = (e: { width?: number; style?: string } | undefined): boolean => !!e && (e.width === undefined || e.width > 0) && e.style !== "none";
  if (!b) return false;
  if (on(b.left)) { out.push({ left: box.left, top: box.top, right: box.left + 1, bottom: box.bottom }); any = true; }
  if (on(b.right)) { out.push({ left: box.right - 1, top: box.top, right: box.right, bottom: box.bottom }); any = true; }
  if (on(b.top)) { out.push({ left: box.left, top: box.top, right: box.right, bottom: box.top + 1 }); any = true; }
  if (on(b.bottom)) { out.push({ left: box.left, top: box.bottom - 1, right: box.right, bottom: box.bottom }); any = true; }
  return any;
}

/** What the band's elements print, except those in `skip`. */
function bandInk(report: Report, band: Band, skip: string[]): BandInk {
  const m: BandInk = { ink: [], frames: [] };
  for (let i = 0; i < band.elements.length; i++) {
    const id = band.elements[i];
    const el = report.elements[id] as unknown as Obj | undefined;
    if (!el || el.visible === false || skip.indexOf(id) >= 0) continue;
    const box = boxOf(el);
    if (el.type === "rectangle") {
      if (!isLightColor(el.fillColor)) { m.ink.push(box); continue; }
      const had = bordersInk(el.borders, box, m.ink);
      if (!had && el.borderWidth > 0) bordersInk({ left: { width: 1, style: "solid", color: "" }, right: { width: 1, style: "solid", color: "" }, top: { width: 1, style: "solid", color: "" }, bottom: { width: 1, style: "solid", color: "" } }, box, m.ink);
      m.frames.push(box);
      continue;
    }
    if (el.type !== "text") { m.ink.push(box); continue; }
    if (!isLightColor(el.backgroundColor)) { m.ink.push(box); continue; }
    if (bordersInk(el.borders, box, m.ink)) m.frames.push(box);
    const hasText = !!el.expression || (el.content && String(el.content).replace(/\s+/g, "") !== "");
    if (!hasText) continue;
    const s = textSpan(el);
    m.ink.push({ left: s.start, top: el.y, right: s.end, bottom: el.y + el.height });
  }
  return m;
}

function touches(ink: Rect[], l: number, t: number, r: number, b: number): boolean {
  for (let i = 0; i < ink.length; i++) {
    const k = ink[i];
    if (k.left < r && l < k.right && k.top < b && t < k.bottom) return true;
  }
  return false;
}

/** Where the code fits without touching ink or crossing the band's bottom: top row first, right-most column first. */
function freeQrSpot(m: BandInk, contentWidth: number, bandHeight: number): { x: number; y: number } | null {
  const xs = [contentWidth - QR_SIZE - QR_GAP];
  for (let i = 0; i < m.frames.length; i++) {
    if (m.frames[i].right > contentWidth - QR_SIZE - QR_GAP) xs.push(m.frames[i].right - 1 - QR_GAP - QR_SIZE);
  }
  xs.sort((a, b) => b - a);
  for (let y = QR_TOP; y + QR_SIZE + QR_GAP <= bandHeight; y++) {
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      if (x >= 0 && !touches(m.ink, x - QR_GAP, y - QR_GAP, x + QR_SIZE + QR_GAP, y + QR_SIZE + QR_GAP)) return { x, y };
    }
  }
  return null;
}

function placeQr(ctx: ConvCtx, report: Report, contentWidth: number): void {
  const candidates: Band[] = [];
  const types = ["title", "reportHeader", "pageHeader"];
  for (let t = 0; t < types.length; t++) {
    for (let i = 0; i < report.bands.length; i++) {
      if (report.bands[i].type === types[t]) {
        candidates.push(report.bands[i]);
        break;
      }
    }
  }
  for (let i = 0; i < candidates.length; i++) {
    const band = candidates[i];
    const spot = freeQrSpot(bandInk(report, band, []), contentWidth, band.height);
    if (!spot) continue;
    band.elements.push(addQrCode(ctx, { name: QR_NAME, x: spot.x, y: spot.y, size: QR_SIZE, value: "[" + REPORT_QR_LINK + "]" }));
    return;
  }
  issue(ctx, "info", "No free space at the top right of the header: the record QR code was not added");
}

/**
 * Where the revision stamp starts when it shares the Print-On text's padding: the text's width plus three
 * spaces, from the font's real widths. Undefined for a font or weight not in PRINT_ON_EM.
 */
function stampAfterText(el: Obj): number | undefined {
  const m = el.font && !el.font.bold ? PRINT_ON_EM[el.font.family] : undefined;
  if (!m || !el.font.size) return undefined;
  return el.x + (m.text + REV_SPACES * m.space) * el.font.size;
}

/** Where the Print-On text ends (estimated). */
function printOnEnd(el: Obj): number {
  const size = el.font && el.font.size ? el.font.size : ptToPx(10);
  const tw = Math.min(estimateWidth(PRINT_ON_SAMPLE, size, !!(el.font && el.font.bold)) + PAD, el.width);
  if (el.horizontalAlign === "center") return el.x + (el.width + tw) / 2;
  if (el.horizontalAlign === "right") return el.x + el.width;
  return el.x + tw;
}

function placeRevisions(ctx: ConvCtx, report: Report, contentWidth: number): void {
  for (let b = 0; b < report.bands.length; b++) {
    const band = report.bands[b];
    const found: string[] = [];
    for (let i = 0; i < band.elements.length; i++) {
      const el = report.elements[band.elements[i]] as unknown as Obj | undefined;
      if (el && el.type === "text" && el.content === PRINT_ON) found.push(band.elements[i]);
    }
    for (let f = 0; f < found.length; f++) {
      const on = report.elements[found[f]] as unknown as Obj;
      // Left-aligned text in an invisible box ends inside it, so the stamp may sit over the empty rest of
      // the box; a box with a border or background is ink, and so is any other alignment: stamp goes past it.
      const left = on.horizontalAlign !== "right" && on.horizontalAlign !== "center";
      const visibleBox = bordersInk(on.borders, boxOf(on), []) || !isLightColor(on.backgroundColor) || (on.backgroundColor !== undefined && on.backgroundColor !== "" && on.backgroundColor !== "transparent");
      const inText = left && !visibleBox;
      const after = inText ? stampAfterText(on) : undefined;
      const x = Math.ceil((after !== undefined ? after : inText ? printOnEnd(on) + REV_GAP : on.x + on.width + REV_GAP) * 100) / 100;
      let limit = contentWidth;
      const ink = bandInk(report, band, [found[f]]).ink;
      for (let i = 0; i < ink.length; i++) {
        const k = ink[i];
        // Thin horizontal lines (a band border) are not beside the text.
        if (k.bottom - k.top <= 1 || k.top >= on.y + on.height || k.bottom <= on.y || k.right <= x) continue;
        limit = Math.min(limit, Math.max(k.left - QR_GAP, x));
      }
      if (limit - x < REV_MIN_WIDTH) {
        issue(ctx, "info", "No room beside 'Print On' for the revision stamp", band.id, on.name);
        continue;
      }
      const id = addPlainText(ctx, { name: REV_NAME, x, y: on.y, width: Math.floor((limit - x) * 100) / 100 - 0.01, height: on.height, text: "[" + REPORT_REVISION + "]", size: on.font && on.font.size ? on.font.size : ptToPx(10), bold: false, align: "left", family: on.font && on.font.family ? on.font.family : undefined });
      const rev = report.elements[id] as unknown as Obj;
      rev.font.color = REV_COLOR;
      // Same padding and vertical alignment as the Print-On text (FastReport prints both in one text): one baseline,
      // and the x above is where the stamp's text starts.
      if (on.padding) rev.padding = { top: on.padding.top, right: on.padding.right, bottom: on.padding.bottom, left: on.padding.left };
      if (on.verticalAlign) rev.verticalAlign = on.verticalAlign;
      band.elements.push(id);
    }
  }
}

/**
 * Add the record QR code and the revision stamp. Runs after `bakePrintHeader` so the baked BU and
 * filter blocks count as ink. Mutates `report` and `ctx`.
 */
export function bakeQrAndRevision(ctx: ConvCtx, report: Report): void {
  const contentWidth = report.pageSettings.width - report.pageSettings.marginLeft - report.pageSettings.marginRight;
  placeQr(ctx, report, contentWidth);
  placeRevisions(ctx, report, contentWidth);
}
