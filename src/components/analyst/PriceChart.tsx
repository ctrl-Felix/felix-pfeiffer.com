"use client";

import { useEffect, useState, type PointerEvent } from "react";
import { useSvgId } from "@/components/Icons";
import type { ChartRange, PriceSeries } from "@/lib/priceSeries";
import { formatPrice, formatSigned } from "./formats";

const ranges: { id: ChartRange; label: string }[] = [
  { id: "1d", label: "1D" },
  { id: "5d", label: "1W" },
  { id: "1mo", label: "1M" },
  { id: "6mo", label: "6M" },
  { id: "1y", label: "1Y" },
  { id: "5y", label: "5Y" },
];

const width = 1000;
const height = 260;

type Loaded = { key: string; series: PriceSeries | null };

function formatTime(seconds: number, range: ChartRange) {
  const date = new Date(seconds * 1000);
  if (range === "1d" || range === "5d") return date.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function Plot({ series }: { series: PriceSeries }) {
  const gradientId = useSvgId("price");
  const [hover, setHover] = useState<number | null>(null);
  const values = series.points.map((point) => point[1]);
  const baseline = series.range === "1d" && series.previousClose ? series.previousClose : values[0];
  const low = Math.min(...values, baseline);
  const high = Math.max(...values, baseline);
  const padding = (high - low) * 0.08 || Math.abs(high) * 0.01 || 1;
  const top = high + padding;
  const bottom = low - padding;
  const x = (index: number) => (index / (values.length - 1)) * width;
  const y = (value: number) => ((top - value) / (top - bottom)) * height;
  const line = values.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`).join("");
  const shown = hover ?? values.length - 1;
  const change = ((values[shown] / baseline) - 1) * 100;
  const color = values[values.length - 1] >= baseline ? "#0a7d3b" : "#c4281e";
  const ticks = [top - padding, (top + bottom) / 2, bottom + padding];

  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left) / Math.max(1, box.width - 56)) * (values.length - 1));
    setHover(Math.min(values.length - 1, Math.max(0, index)));
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 text-[12px]">
        <span className="text-[15px] font-semibold tabular-nums">{formatPrice(values[shown], series.currency)}</span>
        <span className={`tabular-nums ${change >= 0 ? "text-[#0a7d3b]" : "text-[#c4281e]"}`}>{formatSigned(change)}</span>
        <span className="text-black/45">{hover === null ? (series.range === "1d" ? "since previous close" : "in this period") : formatTime(series.points[shown][0], series.range)}</span>
      </div>
      <div className="relative h-56 touch-none pr-14" onPointerMove={track} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.18" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <line key={tick} x1="0" x2={width} y1={y(tick)} y2={y(tick)} stroke="rgba(0,0,0,0.08)" vectorEffect="non-scaling-stroke" />
          ))}
          {series.range === "1d" && series.previousClose && <line x1="0" x2={width} y1={y(baseline)} y2={y(baseline)} stroke="rgba(0,0,0,0.35)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          <path d={`${line}L${width} ${height}L0 ${height}Z`} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={height} stroke="rgba(0,0,0,0.3)" vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover !== null && (
          <span
            className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
            style={{ left: `calc((100% - 3.5rem) * ${x(hover) / width})`, top: `${(y(values[hover]) / height) * 100}%`, background: color }}
          />
        )}
        {ticks.map((tick) => (
          <span key={tick} className="absolute right-0 -translate-y-1/2 text-[10px] tabular-nums text-black/45" style={{ top: `${(y(tick) / height) * 100}%` }}>
            {formatPrice(tick, series.currency)}
          </span>
        ))}
      </div>
      <div className="mt-1 flex justify-between pr-14 text-[10px] text-black/45">
        <span>{formatTime(series.points[0][0], series.range)}</span>
        <span>{formatTime(series.points[series.points.length - 1][0], series.range)}</span>
      </div>
    </div>
  );
}

export default function PriceChart({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<ChartRange>("1y");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${symbol}:${range}`;

  useEffect(() => {
    let active = true;
    fetch(`/api/analyst/chart?symbol=${encodeURIComponent(symbol)}&range=${range}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((series: PriceSeries) => active && setLoaded({ key, series }))
      .catch(() => active && setLoaded({ key, series: null }));
    return () => {
      active = false;
    };
  }, [key, symbol, range]);

  const current = loaded?.key === key ? loaded : null;
  return (
    <div>
      <div className="mb-3 flex gap-1" role="tablist" aria-label="Chart range">
        {ranges.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === range}
            onClick={() => setRange(item.id)}
            className={`rounded-md px-2 py-0.5 text-[12px] ${item.id === range ? "bg-black/80 text-white" : "text-black/60 hover:bg-black/5"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {!current && <p className="flex h-64 items-center justify-center text-[13px] text-black/45">Loading chart…</p>}
      {current && !current.series && <p className="flex h-64 items-center justify-center text-[13px] text-black/45">The chart is unavailable right now.</p>}
      {current?.series && <Plot series={current.series} />}
    </div>
  );
}
