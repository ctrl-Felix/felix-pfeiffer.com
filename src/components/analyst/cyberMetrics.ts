import type { CyberRow } from "@/lib/cyberDashboard";
import { formatMultiple, formatPercent, formatSigned, formatUsdMillions, type Metric } from "./formats";

export const cyberMetrics: Metric<CyberRow>[] = [
  {
    id: "ruleOf40",
    label: "Rule of 40",
    short: "Rule of 40",
    description: "Revenue growth plus free cash flow margin. Above 40% counts as healthy for a software company.",
    value: (row) => row.ruleOf40,
    format: formatPercent,
  },
  { id: "revenue", label: "Revenue", short: "Revenue", value: (row) => row.revenue, format: formatUsdMillions },
  { id: "revenueGrowth", label: "Revenue growth", short: "Growth", value: (row) => row.revenueGrowth, format: formatSigned },
  { id: "grossMargin", label: "Gross margin", short: "Gross margin", value: (row) => row.grossMargin, format: formatPercent },
  { id: "operatingMargin", label: "Operating margin (GAAP)", short: "Op. margin", value: (row) => row.operatingMargin, format: formatPercent },
  { id: "freeCashFlowMargin", label: "Free cash flow margin", short: "FCF margin", value: (row) => row.freeCashFlowMargin, format: formatPercent },
  { id: "marketCap", label: "Market cap", short: "Mkt cap", value: (row) => row.marketCap, format: formatUsdMillions, live: true },
  { id: "priceToSales", label: "Price to sales", short: "P/S", value: (row) => row.priceToSales, format: formatMultiple, lowerIsBetter: true, live: true },
  { id: "priceToEarnings", label: "Price to earnings", short: "P/E", value: (row) => row.priceToEarnings, format: formatMultiple, lowerIsBetter: true, live: true },
  { id: "yearChange", label: "Share price, 1 year", short: "1Y", value: (row) => row.yearChange, format: formatSigned, live: true },
];
