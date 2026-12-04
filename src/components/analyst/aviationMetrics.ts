import type { AirlineRow } from "@/lib/aviationDashboard";
import { formatEurMillions, formatMultiple, formatPercent, formatSigned, type Metric } from "./formats";

export const aviationMetrics: Metric<AirlineRow>[] = [
  { id: "revenue", label: "Revenue", short: "Revenue", value: (row) => row.revenueEur, format: formatEurMillions },
  { id: "operatingMargin", label: "Operating margin", short: "Op. margin", value: (row) => row.operatingMargin, format: formatPercent },
  { id: "netMargin", label: "Net margin", short: "Net margin", value: (row) => row.netMargin, format: formatPercent },
  { id: "marketCap", label: "Market cap", short: "Mkt cap", value: (row) => row.marketCapEur, format: formatEurMillions, live: true },
  { id: "priceToEarnings", label: "Price to earnings", short: "P/E", value: (row) => row.priceToEarnings, format: formatMultiple, lowerIsBetter: true, live: true },
  { id: "yearChange", label: "Share price, 1 year", short: "1Y", value: (row) => row.yearChange, format: formatSigned, live: true },
  { id: "passengers", label: "Passengers", short: "Passengers", value: (row) => row.passengers, format: (value) => `${value.toFixed(1)}m` },
  { id: "loadFactor", label: "Load factor", short: "Load factor", value: (row) => row.loadFactor, format: formatPercent },
  { id: "revenuePerPassenger", label: "Revenue per passenger", short: "Rev./pax", value: (row) => row.revenuePerPassengerEur, format: (value) => `€${Math.round(value)}` },
];
