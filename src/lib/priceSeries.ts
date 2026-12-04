import { airlines } from "@/data/aviation";
import { securityCompanies } from "@/data/cyber";
import { majorUnits } from "./listedPrice";

export const chartRanges = {
  "1d": { interval: "5m", ttlMs: 5 * 60_000 },
  "5d": { interval: "30m", ttlMs: 5 * 60_000 },
  "1mo": { interval: "1d", ttlMs: 30 * 60_000 },
  "6mo": { interval: "1d", ttlMs: 30 * 60_000 },
  "1y": { interval: "1d", ttlMs: 30 * 60_000 },
  "5y": { interval: "1wk", ttlMs: 60 * 60_000 },
} as const;

export type ChartRange = keyof typeof chartRanges;

export type PriceSeries = { symbol: string; range: ChartRange; currency: string; previousClose: number | null; points: [number, number][] };

const listedSymbols = new Set([...airlines.map((airline) => airline.symbol), ...securityCompanies.map((company) => company.symbol)]);
const cache = new Map<string, { expires: number; series: PriceSeries }>();

export const isListedSymbol = (value: string | null): value is string => value !== null && listedSymbols.has(value);
export const isChartRange = (value: string | null): value is ChartRange => value !== null && Object.hasOwn(chartRanges, value);

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export function parseSeries(symbol: string, range: ChartRange, body: unknown): PriceSeries | null {
  const result = (body as { chart?: { result?: unknown[] } })?.chart?.result?.[0] as
    | { meta?: Record<string, unknown>; timestamp?: unknown[]; indicators?: { quote?: { close?: unknown[] }[] } }
    | undefined;
  const meta = result?.meta;
  if (!meta || typeof meta.currency !== "string" || !Array.isArray(result.timestamp)) return null;
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const scale = majorUnits(1, meta.currency);
  const points: [number, number][] = [];
  result.timestamp.forEach((time, index) => {
    const close = closes[index];
    if (isNumber(time) && isNumber(close)) points.push([time, Math.round(close * scale.price * 10_000) / 10_000]);
  });
  if (points.length < 2) return null;
  const previous = isNumber(meta.chartPreviousClose) ? Math.round(meta.chartPreviousClose * scale.price * 10_000) / 10_000 : null;
  return { symbol, range, currency: scale.currency, previousClose: previous, points };
}

export async function fetchSeries(symbol: string, range: ChartRange, fetcher: typeof fetch = fetch) {
  const key = `${symbol}:${range}`;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.series;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${chartRanges[range].interval}`;
  const response = await fetcher(url, {
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (compatible; felix-pfeiffer.com)" },
  });
  if (!response.ok) throw new Error(`${response.status}`);
  const series = parseSeries(symbol, range, await response.json());
  if (!series) throw new Error("invalid");
  cache.set(key, { expires: Date.now() + chartRanges[range].ttlMs, series });
  return series;
}
