import type { ChartElement, BaseElement } from "../../../../types";
import type { Coverage } from "./types";

type T = Omit<ChartElement, keyof BaseElement>;

export const chartCoverage: Coverage<T> = {
  chartData: { notInPanel: "bespoke ChartProperties (type, title, categories, series)" },
  backgroundColor: [{
    key: "backgroundColor", label: "bgColor", help: "helpChartBg", section: "appearance", editor: "color", bind: true,
  }],
};
