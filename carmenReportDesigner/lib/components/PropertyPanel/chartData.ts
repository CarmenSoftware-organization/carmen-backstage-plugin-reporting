export const splitCsv = (text: string): string[] =>
  text.trim() === "" ? [] : text.split(",").map((v) => v.trim());

/** Parses a comma-separated number list; non-numeric entries are reported, not coerced. */
export function parseNumberList(text: string): { values: number[]; bad: string[] } {
  const values: number[] = [];
  const bad: string[] = [];
  splitCsv(text).forEach((entry) => {
    if (entry === "") return;
    const n = Number(entry);
    if (Number.isFinite(n)) values.push(n);
    else bad.push(entry);
  });
  return { values, bad };
}
