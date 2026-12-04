import type { PriceFields } from "@/lib/listedPrice";

export type DashboardRow = PriceFields & { id: string; name: string; ticker: string; symbol: string; exchange: string; country: string };

export type Metric<Row> = {
  id: string;
  label: string;
  short: string;
  description?: string;
  value: (row: Row) => number | null;
  format: (value: number) => string;
  lowerIsBetter?: boolean;
  live?: boolean;
};

const symbols: Record<string, string> = { EUR: "€", USD: "$", GBP: "£", NOK: "NOK " };

export function compactMillions(currency: string) {
  const symbol = symbols[currency] ?? `${currency} `;
  return (value: number) => {
    const sign = value < 0 ? "-" : "";
    const size = Math.abs(value);
    return size >= 1000 ? `${sign}${symbol}${(size / 1000).toFixed(1)}bn` : `${sign}${symbol}${Math.round(size)}m`;
  };
}

export const formatEurMillions = compactMillions("EUR");
export const formatUsdMillions = compactMillions("USD");

export function formatMillions(value: number, currency: string) {
  const symbol = symbols[currency] ?? `${currency} `;
  const sign = value < 0 ? "-" : "";
  const size = Math.abs(value);
  return size >= 1000 ? `${sign}${symbol}${(size / 1000).toFixed(2)}bn` : `${sign}${symbol}${size.toFixed(1)}m`;
}

export const formatPercent = (value: number) => `${value.toFixed(1)}%`;
export const formatSigned = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
export const formatMultiple = (value: number) => `${value.toFixed(1)}x`;

export function formatPrice(value: number, currency: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function priceNote(pricesLive: boolean, generated: string) {
  const time = new Date(generated).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  return pricesLive ? `Share prices from Yahoo Finance, delayed, loaded ${time}.` : "Share prices are unavailable right now.";
}

export function ranked<Row>(rows: Row[], metric: Metric<Row>) {
  const known = rows.filter((row) => metric.value(row) !== null);
  const missing = rows.filter((row) => metric.value(row) === null);
  known.sort((a, b) => {
    const difference = (metric.value(b) as number) - (metric.value(a) as number);
    return metric.lowerIsBetter ? -difference : difference;
  });
  return [...known, ...missing];
}

export const cardClass = "rounded-xl bg-[#fbfbfd] p-3 shadow-[0_0_0_0.5px_rgba(0,0,0,0.06)]";
export const headingClass = "mb-2 text-xs font-medium uppercase tracking-wide text-black/45";
export const changeTone = (value: number | null) => (value === null ? "text-black/35" : value >= 0 ? "text-[#0a7d3b]" : "text-[#c4281e]");
