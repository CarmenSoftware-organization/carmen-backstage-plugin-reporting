import { describe, expect, it } from "vitest";
import { convertFrxCore } from "./convertFrx";

/** A one-group list report around the given data-band objects. */
function frx(objects: string, opts: { totals?: string; dataBandAttrs?: string; groupObjects?: string } = {}): string {
  return (
    '<?xml version="1.0" encoding="utf-8"?><Report ScriptLanguage="CSharp"><Dictionary>' +
    '<TableDataSource Name="Main" ReferenceName="Report.Main">' +
    '<Column Name="Code" DataType="System.String"/><Column Name="GroupBy" DataType="System.String"/>' +
    '<Column Name="Status" DataType="System.String"/><Column Name="Qty" DataType="System.Double"/>' +
    '<Column Name="Net" DataType="System.Double"/><Column Name="Disc" DataType="System.Double"/>' +
    "</TableDataSource>" +
    (opts.totals || "") +
    '</Dictionary><ReportPage Name="Page1" PaperWidth="210" PaperHeight="297">' +
    '<GroupHeaderBand Name="GroupHeader1" Width="718" Height="20" Condition="[Main.Code]">' +
    (opts.groupObjects || "") +
    '<DataBand Name="Data1" Width="718" Height="18" DataSource="Main" ' +
    (opts.dataBandAttrs || "") +
    ">" +
    objects +
    "</DataBand>" +
    '<GroupFooterBand Name="GroupFooter1" Width="718" Height="18"/>' +
    "</GroupHeaderBand></ReportPage></Report>"
  );
}

const text = (attrs: string, inner = "") => '<TextObject Name="T1" Left="0" Top="0" Width="100" Height="18" ' + attrs + (inner ? ">" + inner + "</TextObject>" : "/>");

function convert(xml: string) {
  const r = convertFrxCore(xml, { name: "Sample v2" });
  const el = (name: string) => r.report.elements[name] as unknown as Record<string, any>;
  const band = (type: string) => r.report.bands.filter((b) => b.type === type)[0];
  return { ...r, el, band, messages: r.issues.map((i) => i.message) };
}

describe("FastReport expressions", () => {
  it("keeps a number mask on a number field quiet, and checks one on a text field", () => {
    const levelOf = (expr: string) => {
      const c = convert(frx(text('Text="' + expr + '"')));
      return c.issues.filter((i) => i.message.indexOf("C# expression was translated") === 0).map((i) => i.level);
    };
    expect(levelOf("[String.Format(&quot;{0:#,##0.00;(#,##0.00)}&quot;, [Main.Qty])]")).toEqual(["info"]);
    expect(levelOf("[[Main.Net].ToString(&quot;N2&quot;)]")).toEqual(["info"]);
    expect(levelOf("[String.Format(&quot;{0:N2}&quot;, [Main.Code])]")).toEqual(["warning"]);
    expect(levelOf("[String.Format(&quot;{0:dd/MM/yyyy}&quot;, [Main.Qty])]")).toEqual(["warning"]);
  });

  it("keeps FastReport ShiftMode Never and WhenOverlapped, and leaves Always as the default", () => {
    const c = convert(frx(text('Text="a" ShiftMode="Never"') + text('Text="b" ShiftMode="WhenOverlapped"').replace("T1", "T2") + text('Text="c"').replace("T1", "T3")));
    expect(c.el("t1").shiftMode).toBe("never");
    expect(c.el("t2").shiftMode).toBe("whenOverlapped");
    expect(c.el("t3").shiftMode).toBeUndefined();
  });

  it("keeps FastReport GrowToBottom", () => {
    const c = convert(frx(text('Text="a" GrowToBottom="true"') + text('Text="b"').replace("T1", "T2")));
    expect(c.el("t1").growToBottom).toBe(true);
    expect(c.el("t2").growToBottom).toBeUndefined();
  });

  it("adds two number fields as numbers, since the print service sends NUMERIC columns as text", () => {
    const totals =
      '<Total Name="Grp_Price" Expression="[Main.Net] + [Main.Disc]" Evaluator="Data1" PrintOn="GroupFooter1"/>' +
      '<Total Name="Grp_Open" Expression="[Main.Status] == &quot;void&quot; ? 0 : [Main.Qty]" Evaluator="Data1" PrintOn="GroupFooter1"/>';
    const c = convert(frx(text('Text="[Grp_Price] [Grp_Open]"') + text('Text="[[Main.Net] + [Main.Disc] * 2] [[Main.Code] + [Main.Qty]]"').replace("T1", "T2"), { totals }));
    expect(c.el("t1").content).toContain("Sum('=ToNumber(({Net} ?? 0)) + ToNumber(({Disc} ?? 0))', 'report')");
    expect(c.el("t2").content).toContain("ToNumber(({Net} ?? 0)) + ToNumber(({Disc} ?? 0)) * 2");
    // text joined to a number stays a join
    expect(c.el("t2").content).toContain("({Code} ?? '') + ({Qty} ?? 0)");
    // a negated or bracketed number on the other side still adds
    const c2 = convert(frx(text('Text="[-[Main.Net] + [Main.Disc]] [([Main.Net] + [Main.Disc]) + [Main.Qty]] [[Main.Qty] + ([Main.Net] * [Main.Disc])]"')));
    expect(c2.el("t1").content).toContain("ToNumber(-({Net} ?? 0)) + ToNumber(({Disc} ?? 0))");
    expect(c2.el("t1").content).toContain("(ToNumber(({Net} ?? 0)) + ToNumber(({Disc} ?? 0))) + ToNumber(({Qty} ?? 0))");
    expect(c2.el("t1").content).toContain("ToNumber(({Qty} ?? 0)) + (({Net} ?? 0) * ({Disc} ?? 0))");
    const totalLevels = c.issues.filter((i) => i.message.indexOf("Total [") === 0).map((i) => i.level);
    expect(totalLevels).toEqual(["info", "info"]);
  });

  it("translates string methods to formula functions", () => {
    const c = convert(frx(text('Text="[[Main.GroupBy].ToLower() == &quot;vendor&quot; ? &quot;Vendor&quot; : &quot;Location&quot;]"')));
    expect(c.el("t1").content).toBe("=If(Lower(({GroupBy} ?? '')) == 'vendor', 'Vendor', 'Location')");
  });

  it("translates Replace, Substring and Length", () => {
    const c = convert(frx(text('Text="[[Main.Code].Length == 10 ? [Main.Code].Substring(6, 4) : [Main.Code].Replace(&quot;, &quot;, &quot;-&quot;)]"')));
    expect(c.el("t1").content).toBe("=If(Length(({Code} ?? '')) == 10, Substring(({Code} ?? ''), 6, 4), Replace(({Code} ?? ''), ', ', '-'))");
  });

  it("translates String.Format with a numeric format to Format", () => {
    const c = convert(frx(text('Text="[String.Format(&quot;{0:#,##0.00;(#,##0.00)}&quot;, [Main.Qty])]"')));
    expect(c.el("t1").content).toBe("=Format(({Qty} ?? 0), '#,##0.00;(#,##0.00)')");
  });

  it("keeps a call it does not know unconverted and red", () => {
    const c = convert(frx(text('Text="[Report.GetColumnValue(&quot;Main.Qty&quot;)]"')));
    expect(c.el("t1").font.color).toBe("#cc0000");
  });

  it("prints a negative number in parentheses for NegativePattern 0", () => {
    const c = convert(frx(text('Text="[Main.Qty]" Format="Number" Format.DecimalDigits="2" Format.NegativePattern="0"')));
    expect(c.el("t1").content).toBe("=Format({Qty}, '#,##0.00;(#,##0.00)')");
  });
});

describe("FastReport visibility and highlight", () => {
  it("turns VisibleExpression into the element's visible expression", () => {
    const c = convert(frx(text('Text="x" VisibleExpression="[Main.Status] != &quot;fifo&quot;"')));
    expect(c.el("t1").expressions).toEqual({ visible: "=({Status} ?? '') != 'fifo'" });
  });

  it("turns a band VisibleExpression into the band's visible expression", () => {
    const c = convert(frx(text('Text="x"'), { dataBandAttrs: 'VisibleExpression="[Main.Code] != &quot;&quot;"' }));
    expect(c.band("data").expressions).toEqual({ visible: "=({Code} ?? '') != ''" });
  });

  it("turns a Highlight condition into a font colour expression", () => {
    const c = convert(frx(text('Text="[Main.Qty]"', '<Highlight><Condition Expression="[Main.Qty] &lt; 0" TextFill.Color="Red"/></Highlight>')));
    expect(c.el("t1").expressions).toEqual({ "font.color": "=If(({Qty} ?? 0) < 0, '#ff0000', '#000000')" });
  });

  it("reads the text colour from TextFill.Color", () => {
    const c = convert(frx(text('Text="x" TextFill.Color="DimGray"')));
    expect(c.el("t1").font.color).toBe("#696969");
  });
});

describe("FastReport bands", () => {
  it("does not report a group header's own objects as lost", () => {
    const c = convert(frx(text('Text="x"'), { groupObjects: '<TextObject Name="G1" Left="0" Top="0" Width="100" Height="18" Text="[Main.Code]"/>' }));
    expect(c.el("g1").content).toBe("={Code}");
    expect(c.messages.filter((m) => m.indexOf("outside any band") >= 0)).toEqual([]);
  });

  it("keeps a data header with its first row when KeepWithData is set", () => {
    const header = (attrs: string) => '<DataHeaderBand Name="DataHeader1" Width="718" Height="18" RepeatOnEveryPage="true" ' + attrs + "/>";
    const kept = convert(frx(header('KeepWithData="true"') + text('Text="x"')));
    // the data header is the only repeating group header in the sample
    const dataHeader = (r: typeof kept) => r.report.bands.filter((b) => b.type === "groupHeader" && b.repeatOnEveryPage)[0];
    expect(dataHeader(kept).keepTogether).toBe(true);
    const plain = convert(frx(header("") + text('Text="x"')));
    expect(dataHeader(plain).keepTogether).toBeUndefined();
  });

  it("converts a data band Filter", () => {
    const c = convert(frx(text('Text="x"'), { dataBandAttrs: 'Filter="[Main.Qty] &gt; 0"' }));
    expect(c.band("data").filterExpression).toBe("=({Qty} ?? 0) > 0");
  });

  it("groups by a translated expression when the Condition is not a plain field", () => {
    const xml = frx(text('Text="x"')).replace('Condition="[Main.Code]"', 'Condition="[Main.GroupBy].ToLower() == &quot;vendor&quot; ? [Main.Code] : &quot;&quot;"');
    const c = convert(xml);
    const key = "=If(Lower(({GroupBy} ?? '')) == 'vendor', ({Code} ?? ''), '')";
    expect(c.band("groupHeader").groupExpression).toBe(key);
    expect(c.band("groupFooter").groupExpression).toBe(key);
  });

  it("sorts by a translated expression", () => {
    const c = convert(frx(text('Text="x"') + '<Sort><Sort Expression="[Main.GroupBy] + [Main.Code]"/></Sort>'));
    expect(c.band("data").sortExpressions).toEqual(["=({GroupBy} ?? '') + ({Code} ?? '')"]);
  });

  it("sums a computed total row by row", () => {
    const totals = '<Total Name="All_Price" Expression="[Main.Net] + [Main.Disc]" Evaluator="Data1"/>';
    const c = convert(frx(text('Text="[All_Price]"'), { totals }));
    expect(c.el("t1").content).toBe("=Sum('=ToNumber(({Net} ?? 0)) + ToNumber(({Disc} ?? 0))', 'report')");
  });

  it("trusts a condition on a total of a named field, but not on one inferred from its name", () => {
    const totals =
      '<Total Name="Grp_Qty" Expression="[Main.Qty]" Evaluator="Data1"/><Total Name="Sum_Net" Expression="0" Evaluator="Data1"/>';
    const levelOf = (cond: string) => {
      const c = convert(frx(text('Text="x" VisibleExpression="' + cond + '"'), { totals }));
      return c.issues.filter((i) => i.message.indexOf("VisibleExpression was translated") === 0).map((i) => i.level);
    };
    expect(levelOf("[Grp_Qty] == 0")).toEqual(["info"]);
    expect(levelOf("[Grp_Qty] &gt; -0.005 &amp;&amp; [Grp_Qty] &lt; 0.005")).toEqual(["info"]);
    expect(levelOf("[Sum_Net] == 0")).toEqual(["warning"]);
  });
});

/** A print form: title, page header, a data band, a summary with signature slots, a page footer. */
function formFrx(): string {
  return (
    '<?xml version="1.0" encoding="utf-8"?><Report ScriptLanguage="CSharp"><Dictionary>' +
    '<TableDataSource Name="DocHeader" ReferenceName="Report.DocHeader"><Column Name="No" DataType="System.String"/>' +
    '<Column Name="Sig1Label" DataType="System.String"/><Column Name="Sig1Name" DataType="System.String"/><Column Name="Sig2Name" DataType="System.String"/>' +
    '<Column Name="Made" DataType="System.DateTime"/></TableDataSource>' +
    '<TableDataSource Name="DocDetail" ReferenceName="Report.DocDetail"><Column Name="Qty" DataType="System.Double"/></TableDataSource>' +
    '</Dictionary><ReportPage Name="Page1" PaperWidth="210" PaperHeight="297">' +
    '<ReportTitleBand Name="ReportTitle1" Width="718" Height="40"><TextObject Name="TitleText" Width="400" Height="20" Text="Inventory Adjustment"/></ReportTitleBand>' +
    '<PageHeaderBand Name="PageHeader1" Width="718" Height="40"><TextObject Name="HeaderNo" Width="200" Height="18" Text="No: [DocHeader.No]" Font="Tahoma, 8pt, style=Bold"/>' +
    '<TextObject Name="HeaderMade" Top="20" Width="200" Height="18" Text="[DocHeader.Made]" Format="Custom" Format.Format="dd/MM/yyyy"/></PageHeaderBand>' +
    '<DataBand Name="Data1" Width="718" Height="18" DataSource="DocDetail"><TextObject Name="Qty" Width="100" Height="18" Text="[DocDetail.Qty]"/></DataBand>' +
    '<ReportSummaryBand Name="Summary1" Width="718" Height="60">' +
    '<TextObject Name="SigName1" Width="140" Height="20" Text="([DocHeader.Sig1Name])"/>' +
    '<TextObject Name="SigLabel2" Left="150" Width="140" Height="20" Text="([DocHeader.Sig2Name])" VisibleExpression="[DocHeader.No] != &quot;&quot;"/>' +
    '<LineObject Name="SigLine3" Left="300" Top="20" Width="140" Height="0"/>' +
    "</ReportSummaryBand>" +
    '<PageFooterBand Name="PageFooter1" Width="718" Height="20"><TextObject Name="PFDate" Width="300" Height="18" Text="Print On [Date]" Format="Date" Format.Format="d" VertAlign="Center" Font="Tahoma, 7pt"/></PageFooterBand>' +
    "</ReportPage></Report>"
  );
}

describe("FastReport print forms", () => {
  const form = (isForm: boolean) => {
    const r = convertFrxCore(formFrx(), { name: "Form v2", form: isForm });
    const el = (id: string) => r.report.elements[id] as unknown as Record<string, any>;
    return { ...r, el, types: r.report.bands.map((b) => b.type) };
  };

  it("prints the report title once above the page header, as FastReport does", () => {
    expect(form(true).types).toEqual(["title", "pageHeader", "data", "reportFooter", "pageFooter"]);
  });

  it("bakes the BU block into a list report but not into a print form", () => {
    expect(form(false).el("txtHotel")).toBeDefined();
    expect(form(true).el("txtHotel")).toBeUndefined();
  });

  it("sizes fonts in px from FastReport points, Arial 10pt when the object names none", () => {
    const c = form(true);
    expect(c.el("qty").font).toMatchObject({ family: "Liberation Sans", size: 13.33, bold: false });
    expect(c.el("headerNo").font).toMatchObject({ family: "Sarabun", size: 10.67, bold: true });
  });

  it("hides a signature slot the document leaves without a caption or a name", () => {
    const c = form(true);
    expect(c.el("sigName1").expressions.visible).toBe("=Trim({DocHeader.Sig1Label}) != '' || Trim({DocHeader.Sig1Name}) != ''");
    expect(c.el("sigLabel2").expressions.visible).toBe("=(({DocHeader.No} ?? '') != '') && (Trim({DocHeader.Sig2Name}) != '')");
    // no source declares slot 3's columns: left as it is
    expect(c.el("sigLine3").expressions).toBeUndefined();
  });

  it("lets the band of the signature slots shrink, so an unsigned form prints no blank last page", () => {
    const c = form(true);
    const byType = (t: string) => c.report.bands.filter((b) => b.type === t)[0];
    expect(byType("reportFooter").canShrink).toBe(true);
    expect(byType("data").canShrink).toBeUndefined();
  });

  it("prints the page footer at the foot of every page", () => {
    const c = form(true);
    expect(c.report.bands.filter((b) => b.type === "pageFooter")[0].printOnBottom).toBe(true);
  });

  it("prints dates as the en-US FastReport server does: Gregorian year, M/d/yyyy for d", () => {
    const c = form(true);
    expect(c.el("pFDate").content).toBe("=Concat('Print On ', Format(Today(), 'M/d/yyyy'))");
    expect(c.el("headerMade").content).toBe("=Format({DocHeader.Made}, 'dd/MM/yyyy')");
  });

  it("puts the revision stamp three spaces after the widest Print On date, on the same baseline", () => {
    const c = form(true);
    const on = c.el("pFDate"), rev = c.el("txtRevision");
    expect(on.font.family).toBe("Sarabun");
    // Sarabun: "Print On 00/00/0000" is 9.02 em, a space 0.243 em (micro-report writes "Print On [Date]   Rev. …").
    expect(rev.x).toBeCloseTo(on.x + (9.02 + 3 * 0.243) * on.font.size, 1);
    expect(rev.padding).toEqual(on.padding);
    expect(rev.verticalAlign).toBe("middle");
    expect(rev.y).toBe(on.y);
    expect(rev.font.size).toBe(on.font.size);
  });
});
