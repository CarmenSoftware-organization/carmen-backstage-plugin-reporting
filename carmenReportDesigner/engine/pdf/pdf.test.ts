import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { jsPDF } from "jspdf";
import { describe, expect, it } from "vitest";
import type { Report, ReportElement } from "../../types";
import { usedFamilies } from "../fontFamilies";
import { paginateReport } from "../paginate";
import { FontBook } from "./fonts";
import { type FontSet, renderPdf } from "./index";

// the host's copy of the fonts (vitest runs from the host root)
const FONTS = join(process.cwd(), "public/report-designer/fonts");
const FILES = ["sarabun/Sarabun-Regular.ttf", "liberation-sans/LiberationSans-Regular.ttf", "noto-sans-thai/NotoSansThai-Regular.ttf"];
const haveFonts = FILES.every((f) => existsSync(join(FONTS, f)));
const face = (file: string): FontSet => ({ regular: new Uint8Array(readFileSync(join(FONTS, file))) });

describe("Thai in a Liberation family", () => {
  it("loads Noto Sans Thai with Liberation Sans", () => {
    const report = { elements: { a: { font: { family: "Liberation Sans" } } }, styles: [] } as unknown as Report;
    expect(usedFamilies(report)).toEqual(["Sarabun", "Noto Sans Thai", "Liberation Sans"]);
  });

  it.skipIf(!haveFonts)("draws Thai in Noto Sans Thai, as Windows draws Arial's Thai in an unlooped face", () => {
    const book = (families: Record<string, FontSet>) => new FontBook(new jsPDF({ unit: "px" }), face(FILES[0]), families);
    const runs = (b: FontBook) => b.runs(b.resolve("Liberation Sans", false, false), "No. 1 รับเข้า").map((r) => [r.font.family, r.text]);
    const withNoto = book({ "Liberation Sans": face(FILES[1]), "Noto Sans Thai": face(FILES[2]) });
    expect(runs(withNoto)).toEqual([["Liberation Sans", "No. 1 "], ["Noto Sans Thai", "รับเข้า"]]);
    // not supplied: Sarabun, as before
    expect(runs(book({ "Liberation Sans": face(FILES[1]) }))).toEqual([["Liberation Sans", "No. 1 "], ["Sarabun", "รับเข้า"]]);
  });
});

describe("a text box in the PDF", () => {
  const report = (wordWrap: boolean) =>
    ({
      id: "r", name: "r", version: "1.0.0",
      pageSettings: { width: 400, height: 300, orientation: "landscape", marginTop: 10, marginBottom: 10, marginLeft: 10, marginRight: 10, columns: 1, columnGap: 0 },
      bands: [{ id: "t", type: "title", height: 40, backgroundColor: "transparent", visible: true, elements: ["e"] }],
      elements: {
        e: {
          id: "e", type: "text", name: "e", x: 0, y: 0, width: 60, height: 18, rotation: 0, locked: false, visible: true, zOrder: 1,
          content: "ABCDEF GHIJKL MNOPQR STUVWX", font: { family: "Liberation Sans", size: 12, bold: false, italic: false, underline: false, color: "#000000" },
          backgroundColor: "transparent", borders: {}, padding: { top: 0, right: 2, bottom: 0, left: 2 },
          horizontalAlign: "left", verticalAlign: "middle", wordWrap, autoSize: false,
        } as unknown as ReportElement,
      },
      dataSources: [], parameters: [], styles: [], variables: {},
    }) as unknown as Report;

  /** Every content stream of the PDF, inflated. */
  const content = (pdf: Uint8Array): string => {
    const raw = Buffer.from(pdf).toString("latin1");
    const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let out = "";
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) {
      try {
        out += inflateSync(Buffer.from(m[1], "latin1")).toString("latin1") + "\n";
      } catch {
        // not a deflated stream (font program, image)
      }
    }
    return out;
  };
  const draw = (wordWrap: boolean) => {
    const r = report(wordWrap);
    const assets = { fonts: face(FILES[0]), families: { "Liberation Sans": face(FILES[1]), "Noto Sans Thai": face(FILES[2]) }, images: new Map() };
    return content(renderPdf(r, paginateReport(r, {}), assets));
  };
  const lines = (s: string) => (s.match(/\bTj\b/g) ?? []).length;

  it.skipIf(!haveFonts)("keeps wordWrap false text on one line and cuts it at the box, as the preview does", () => {
    const one = draw(false);
    expect(lines(one)).toBe(1);
    expect(one).toMatch(/\bre\s+W\s+n\b/);
    expect(lines(draw(true))).toBeGreaterThan(1);
  });
});
