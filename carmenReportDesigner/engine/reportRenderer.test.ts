import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Band, Report, ReportElement } from "../types";
import { paginateReport } from "./paginate";
import { computeGroups, sortAndFilterData } from "./reportRenderer";
import { paintedText, pdfTextHeight } from "./pdf";
import { type TextHeightInput, installedTextHeight, withTextHeight } from "./textMeasure";

const rows = [
  { by: "vendor", vendor: "V2", location: "L1", doc: "D3", qty: 1 },
  { by: "vendor", vendor: "V1", location: "L2", doc: "D2", qty: 2 },
  { by: "vendor", vendor: "V1", location: "L1", doc: "D1", qty: 3 },
  { by: "vendor", vendor: "V2", location: "L2", doc: "D3", qty: 4 },
];

describe("computeGroups", () => {
  it("groups by a field", () => {
    expect(computeGroups(rows, "{vendor}").map((g) => g.key + ":" + g.rows.length)).toEqual(["V1:2", "V2:2"]);
  });

  it("groups by a formula evaluated per row", () => {
    const groups = computeGroups(rows, "=If({by} == 'vendor', {vendor}, {location}) + '|' + {location}");
    expect(groups.map((g) => g.key)).toEqual(["V1|L1", "V1|L2", "V2|L1", "V2|L2"]);
  });
});

describe("sortAndFilterData", () => {
  it("sorts by a formula, descending with a leading minus", () => {
    expect(sortAndFilterData(rows, ["=Concat({vendor}, {doc})"]).map((r) => r.doc)).toEqual(["D1", "D2", "D3", "D3"]);
    expect(sortAndFilterData(rows, ["-={qty} * 2"]).map((r) => r.qty)).toEqual([4, 3, 2, 1]);
  });
});

describe("nested groups", () => {
  const text = (id: string, content: string): ReportElement =>
    ({
      id, type: "text", name: id, x: 0, y: 0, width: 100, height: 16, rotation: 0, locked: false, visible: true, zOrder: 1,
      content, font: { family: "Sarabun", size: 8, bold: false, italic: false, underline: false, color: "#000000" },
      backgroundColor: "transparent", borders: {}, padding: { top: 0, right: 0, bottom: 0, left: 0 },
      horizontalAlign: "left", verticalAlign: "top", wordWrap: false, autoSize: false,
    }) as ReportElement;
  const band = (id: string, type: Band["type"], extra: Partial<Band> = {}): Band => ({
    id, type, height: 16, backgroundColor: "transparent", visible: true, elements: ["e_" + id], dataSourceId: "main", ...extra,
  });
  const bands = [
    band("columns", "groupHeader", { repeatOnEveryPage: true }),
    band("vendorHead", "groupHeader", { groupExpression: "{vendor}" }),
    band("docHead", "groupHeader", { groupExpression: "{doc}" }),
    band("row", "data"),
    band("docFoot", "groupFooter", { groupExpression: "{doc}" }),
    band("vendorFoot", "groupFooter", { groupExpression: "{vendor}" }),
  ];
  const elements: Record<string, ReportElement> = {};
  for (const b of bands) elements["e_" + b.id] = text("e_" + b.id, b.id === "docFoot" || b.id === "vendorFoot" ? "=Sum('qty', 'group')" : b.id);
  const report = {
    id: "r", name: "r", version: "1.0.0",
    pageSettings: { width: 600, height: 800, orientation: "portrait", marginTop: 10, marginBottom: 10, marginLeft: 10, marginRight: 10, columns: 1, columnGap: 0 },
    bands, elements,
    dataSources: [{ id: "main", name: "main", type: "json", role: "main", fields: [] }],
    parameters: [], styles: [], variables: {},
  } as unknown as Report;

  it("prints each inner group between its own header and footer, with its own totals", () => {
    const out = paginateReport(report, { main: rows.map((r) => ({ ...r })) }) as unknown as {
      pages: Array<{ bands: Array<{ bandId: string; groupKey?: string; elements: Array<{ content?: string }> }> }>;
    };
    const seq = out.pages[0].bands.map((b) => {
      if (b.bandId === "docFoot" || b.bandId === "vendorFoot") return b.bandId + "=" + b.elements[0].content;
      return b.groupKey && b.bandId !== "columns" ? b.bandId + ":" + b.groupKey : b.bandId;
    });
    expect(seq).toEqual([
      "columns", "vendorHead:V1",
      "docHead:D1", "row", "docFoot=3",
      "docHead:D2", "row", "docFoot=2",
      "vendorFoot=5",
      "columns", "vendorHead:V2",
      "docHead:D3", "row", "row", "docFoot=5",
      "vendorFoot=5",
    ]);
  });
});

describe("printed text and the page footer", () => {
  const text = (id: string, content: string): ReportElement =>
    ({
      id, type: "text", name: id, x: 0, y: 0, width: 100, height: 16, rotation: 0, locked: false, visible: true, zOrder: 1,
      content, font: { family: "Sarabun", size: 8, bold: false, italic: false, underline: false, color: "#000000" },
      backgroundColor: "transparent", borders: {}, padding: { top: 0, right: 0, bottom: 0, left: 0 },
      horizontalAlign: "left", verticalAlign: "top", wordWrap: false, autoSize: false,
    }) as ReportElement;
  const report = (footer: Partial<Band>) =>
    ({
      id: "r", name: "r", version: "1.0.0",
      pageSettings: { width: 600, height: 800, orientation: "portrait", marginTop: 10, marginBottom: 10, marginLeft: 10, marginRight: 10, columns: 1, columnGap: 0 },
      bands: [
        { id: "row", type: "data", height: 16, backgroundColor: "transparent", visible: true, elements: ["e_row"], dataSourceId: "main" },
        { id: "foot", type: "pageFooter", height: 20, backgroundColor: "transparent", visible: true, elements: ["e_foot"], ...footer },
      ],
      elements: { e_row: text("e_row", "{note}"), e_foot: text("e_foot", "Print On") },
      dataSources: [{ id: "main", name: "main", type: "json", role: "main", fields: [] }],
      parameters: [], styles: [], variables: {},
    }) as unknown as Report;
  type Out = { pages: Array<{ bands: Array<{ bandId: string; x?: number; y?: number; elements: ReportElement[] }> }> };
  const data = () => ({ main: [{ note: "[sr-sample] SI-1 | {x}" }, { note: "two" }] });

  it("prints resolved data as it is, even when it looks like a formula", () => {
    const out = paginateReport(report({}), data()) as unknown as Out;
    const band = out.pages[0].bands[0];
    expect(paintedText(band.elements[0] as never, band as never)).toBe("[sr-sample] SI-1 | {x}");
  });

  it("puts a printOnBottom page footer at the foot of the page, the rest where it flows", () => {
    const pinned = (paginateReport(report({ printOnBottom: true }), data()) as unknown as Out).pages[0].bands;
    expect(pinned.map((b) => b.bandId + "@" + b.y)).toEqual(["row@0", "row@16", "foot@760"]);
    const flowing = (paginateReport(report({}), data()) as unknown as Out).pages[0].bands;
    expect(flowing.map((b) => b.bandId + "@" + b.y)).toEqual(["row@undefined", "row@undefined", "foot@undefined"]);
  });
});

describe("band and text heights", () => {
  const cell = (over: Partial<ReportElement> = {}): ReportElement =>
    ({
      id: "e", type: "text", name: "e", x: 0, y: 0, width: 170, height: 18, rotation: 0, locked: false, visible: true, zOrder: 1,
      content: "{v}", font: { family: "Sarabun", size: 10.67, bold: false, italic: true, underline: false, color: "#000000" },
      backgroundColor: "transparent", borders: {}, padding: { top: 0, right: 3, bottom: 0, left: 3 },
      horizontalAlign: "left", verticalAlign: "middle", wordWrap: true, autoSize: true,
      ...over,
    }) as ReportElement;
  const report = (el: ReportElement) =>
    ({
      id: "r", name: "r", version: "1.0.0",
      pageSettings: { width: 600, height: 800, orientation: "portrait", marginTop: 10, marginBottom: 10, marginLeft: 10, marginRight: 10, columns: 1, columnGap: 0 },
      bands: [{ id: "row", type: "data", height: 18, backgroundColor: "transparent", visible: true, elements: ["e"], dataSourceId: "main" }],
      elements: { e: el },
      dataSources: [{ id: "main", name: "main", type: "json", role: "main", fields: [] }],
      parameters: [], styles: [], variables: {},
    }) as unknown as Report;
  type Out = { pages: Array<{ bands: Array<{ height: number }> }> };
  const heights = (r: Report, v: string[]) =>
    (paginateReport(r, { main: v.map((x) => ({ v: x })) }) as unknown as Out).pages[0].bands.map((b) => b.height);

  it("prints a band as tall as it was designed, also below 20px", () => {
    expect(heights(report(cell({ autoSize: false })), ["a", "b"])).toEqual([18, 18]);
  });

  it("grows text with the installed measurement, then puts the estimate back", () => {
    const seen: TextHeightInput[] = [];
    const tall = (t: TextHeightInput) => (seen.push(t), t.text === "long" ? 40 : 10);
    expect(withTextHeight(tall, () => heights(report(cell()), ["long", "short"]))).toEqual([40, 18]);
    expect(seen[0]).toMatchObject({ text: "long", width: 170, size: 10.67, family: "Sarabun", italic: true, padding: { left: 3, right: 3 }, wordWrap: true });
    expect(installedTextHeight()).toBeUndefined();
  });

  // the host's copy of the font (vitest runs from the host root)
  const fontFile = join(process.cwd(), "public/report-designer/fonts/sarabun/Sarabun-Regular.ttf");
  it.skipIf(!existsSync(fontFile))("measures with the fonts the PDF draws with", () => {
    const measure = pdfTextHeight({ fonts: { regular: new Uint8Array(readFileSync(fontFile)) } });
    const at = (text: string, width: number) =>
      measure({ text, width, size: 10.67, family: "Tahoma", padding: { top: 0, right: 3, bottom: 0, left: 3 }, wordWrap: true });
    // one line: 10.67 * 1.15 + the painter's default 2px top and bottom
    expect(at("076-274135", 100)).toBe(17);
    // Thai that fits in one line in Sarabun (the estimate takes it for two)
    expect(at("บจก.จาโกต้า บราเดอร์ส เทรดดิ้ง", 170)).toBe(17);
    expect(at("บจก.จาโกต้า บราเดอร์ส เทรดดิ้ง", 90)).toBe(29);
    // a row of such cells keeps its designed 18px
    const r = report(cell());
    expect(withTextHeight(measure, () => heights(r, ["บจก.จาโกต้า บราเดอร์ส เทรดดิ้ง", "x"]))).toEqual([18, 18]);
  });
});
