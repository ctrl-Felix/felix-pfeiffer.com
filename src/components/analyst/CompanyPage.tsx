"use client";

import type { ReactNode } from "react";
import Fact from "./Fact";
import { cardClass, changeTone, formatPrice, formatSigned, headingClass, ranked, type DashboardRow, type Metric } from "./formats";
import PriceChart from "./PriceChart";

type Props<Row extends DashboardRow> = {
  row: Row;
  rows: Row[];
  metrics: Metric<Row>[];
  peers: string;
  tag: string;
  Facts: (props: { row: Row }) => ReactNode;
  footnote: string;
};

function Quote({ row }: { row: DashboardRow }) {
  if (row.price === null || !row.priceCurrency) return <p className="text-[13px] text-black/45">Share price unavailable right now.</p>;
  const time = row.priceTime ? new Date(row.priceTime * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : null;
  return (
    <div className="text-right">
      <div className="text-2xl font-semibold tabular-nums">{formatPrice(row.price, row.priceCurrency)}</div>
      <div className={`text-[13px] tabular-nums ${changeTone(row.dayChange)}`}>{row.dayChange === null ? "–" : `${formatSigned(row.dayChange)} today`}</div>
      {time && <div className="text-[11px] text-black/40">Delayed, {time}</div>}
    </div>
  );
}

function MarketData<Row extends DashboardRow>({ row, metrics }: { row: Row; metrics: Metric<Row>[] }) {
  const range = row.yearLow !== null && row.yearHigh !== null && row.priceCurrency ? `${formatPrice(row.yearLow, row.priceCurrency)} to ${formatPrice(row.yearHigh, row.priceCurrency)}` : "n/a";
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-[12px]">
      {metrics
        .filter((metric) => metric.live)
        .map((metric) => {
          const value = metric.value(row);
          return <Fact key={metric.id} label={metric.label} value={value === null ? "n/a" : metric.format(value)} />;
        })}
      <Fact label="Day change" value={row.dayChange === null ? "n/a" : formatSigned(row.dayChange)} />
      <Fact label="52 week range" value={range} />
    </dl>
  );
}

function Ranks<Row extends DashboardRow>({ row, rows, metrics }: { row: Row; rows: Row[]; metrics: Metric<Row>[] }) {
  return (
    <ul className="space-y-1 text-[12px]">
      {metrics.map((metric) => {
        const value = metric.value(row);
        const list = ranked(rows, metric).filter((item) => metric.value(item) !== null);
        const position = list.findIndex((item) => item.id === row.id);
        return (
          <li key={metric.id} className="grid grid-cols-[1fr_auto_4.5rem] items-center gap-3 @lg:grid-cols-[1fr_auto_auto_4.5rem]">
            <span className="truncate text-black/60">{metric.label}</span>
            <span className="hidden gap-0.5 @lg:flex" aria-hidden="true">
              {list.map((item, index) => (
                <span key={item.id} className={`h-1.5 w-1.5 rounded-full ${index === position ? "bg-[#0a6cf0]" : "bg-black/15"}`} />
              ))}
            </span>
            <span className="text-right tabular-nums">{value === null ? "n/a" : metric.format(value)}</span>
            <span className="text-right tabular-nums text-black/50">{position < 0 ? "–" : `${position + 1} of ${list.length}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function CompanyPage<Row extends DashboardRow>({ row, rows, metrics, peers, tag, Facts, footnote }: Props<Row>) {
  return (
    <div className="space-y-3">
      <header className={`${cardClass} flex flex-wrap items-end justify-between gap-3`}>
        <div>
          <h2 className="text-xl font-semibold">{row.name}</h2>
          <p className="text-[12px] text-black/50">
            {row.ticker} on {row.exchange} · {row.country} · {tag}
          </p>
        </div>
        <Quote row={row} />
      </header>
      <section className={cardClass}>
        <h3 className={headingClass}>Share price</h3>
        <PriceChart symbol={row.symbol} />
      </section>
      <div className="grid gap-3 @2xl:grid-cols-2">
        <section className={cardClass}>
          <h3 className={headingClass}>Market data</h3>
          <MarketData row={row} metrics={metrics} />
        </section>
        <section className={cardClass}>
          <h3 className={headingClass}>Latest annual results</h3>
          <Facts row={row} />
        </section>
      </div>
      <section className={cardClass}>
        <h3 className={headingClass}>Rank among {rows.length} {peers}</h3>
        <Ranks row={row} rows={rows} metrics={metrics} />
      </section>
      <p className="text-center text-[11px] leading-relaxed text-black/40">{footnote}</p>
    </div>
  );
}
