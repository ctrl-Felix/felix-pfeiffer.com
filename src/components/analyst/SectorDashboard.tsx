"use client";

import { useState, type ReactNode } from "react";
import CompanyPage from "./CompanyPage";
import { cardClass, headingClass, type DashboardRow, type Metric } from "./formats";
import KpiTable from "./KpiTable";
import Movers from "./Movers";
import RankingChart from "./RankingChart";

type Props<Row extends DashboardRow> = {
  rows: Row[];
  pricesLive: boolean;
  metrics: Metric<Row>[];
  initialMetric: string;
  entity: string;
  peers: string;
  tag: (row: Row) => string;
  Facts: (props: { row: Row }) => ReactNode;
  summary: ReactNode;
  footnote: string;
  openId: string | null;
  onOpen: (id: string) => void;
};

export default function SectorDashboard<Row extends DashboardRow>(props: Props<Row>) {
  const { rows, pricesLive, metrics, initialMetric, entity, peers, tag, Facts, summary, footnote, openId, onOpen } = props;
  const [metricId, setMetricId] = useState(initialMetric);
  const metric = metrics.find((item) => item.id === metricId) ?? metrics[0];
  const openRow = rows.find((row) => row.id === openId);

  if (openRow) return <CompanyPage row={openRow} rows={rows} metrics={metrics} peers={peers} tag={tag(openRow)} Facts={Facts} footnote={footnote} />;

  return (
    <div className="space-y-3">
      {summary}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Metric">
        {metrics.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === metric.id}
            onClick={() => setMetricId(item.id)}
            className={`rounded-full px-2.5 py-1 text-[12px] ${item.id === metric.id ? "bg-[#0a6cf0] text-white" : "bg-black/5 text-black/70 hover:bg-black/10"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 @2xl:grid-cols-[1fr_19rem]">
        <section className={cardClass}>
          <h2 className={headingClass}>
            {metric.label}
            {metric.lowerIsBetter ? ", lowest first" : ""}
          </h2>
          {metric.description && <p className="-mt-1 mb-2 text-[11px] text-black/50">{metric.description}</p>}
          {metric.live && !pricesLive ? (
            <p className="py-6 text-center text-[13px] text-black/45">Needs share prices, which are unavailable right now.</p>
          ) : (
            <RankingChart rows={rows} metric={metric} entity={entity} onOpen={onOpen} />
          )}
        </section>
        <section className={cardClass}>
          <h2 className={headingClass}>Today</h2>
          {pricesLive ? <Movers rows={rows} onOpen={onOpen} /> : <p className="text-[12px] text-black/45">Share prices are unavailable right now.</p>}
          <p className="mt-2 text-[11px] text-black/40">Select a {entity} to open its page with chart and figures.</p>
        </section>
      </div>
      <section className={cardClass}>
        <h2 className={headingClass}>All KPIs</h2>
        <KpiTable rows={rows} metrics={metrics} metric={metric} caption={(row) => `${row.ticker} · ${tag(row)}`} nameHeading={entity === "airline" ? "Airline" : "Company"} onMetric={setMetricId} onOpen={onOpen} />
      </section>
      <p className="text-center text-[11px] leading-relaxed text-black/40">{footnote}</p>
    </div>
  );
}
