"use client";

import type { AirlineRow, AviationDashboard as Dashboard } from "@/lib/aviationDashboard";
import AirlineFacts from "./AirlineFacts";
import { aviationMetrics } from "./aviationMetrics";
import { formatEurMillions, formatPercent, priceNote } from "./formats";
import SectorDashboard from "./SectorDashboard";
import SummaryTiles, { sum } from "./SummaryTiles";

function tiles(rows: AirlineRow[]) {
  const revenue = sum(rows.map((row) => row.revenueEur));
  const operatingProfit = sum(rows.map((row) => row.operatingProfitEur));
  const marketCap = sum(rows.map((row) => row.marketCapEur));
  const best = [...rows].sort((a, b) => b.operatingMargin - a.operatingMargin)[0];
  return [
    { label: "Combined revenue", value: formatEurMillions(revenue) },
    { label: "Sector operating margin", value: revenue ? formatPercent((operatingProfit / revenue) * 100) : "n/a" },
    { label: "Best operating margin", value: best ? `${best.name} ${formatPercent(best.operatingMargin)}` : "n/a" },
    { label: "Combined market cap", value: marketCap ? formatEurMillions(marketCap) : "n/a" },
  ];
}

function footnote(data: Dashboard) {
  const rates = `${data.fx.live ? "current" : "approximate"} rates (1 EUR = ${data.fx.GBP.toFixed(4)} GBP, ${data.fx.NOK.toFixed(3)} NOK)`;
  return `Annual figures from each company's latest full-year results; profit measures follow each company's own definition. Amounts in EUR at ${rates}. ${priceNote(data.pricesLive, data.generated)} Not investment advice.`;
}

export default function AviationDashboard({ data, openId, onOpen }: { data: Dashboard; openId: string | null; onOpen: (id: string) => void }) {
  return (
    <SectorDashboard
      rows={data.rows}
      pricesLive={data.pricesLive}
      metrics={aviationMetrics}
      initialMetric="operatingMargin"
      entity="airline"
      peers="airlines"
      tag={(row) => row.model}
      Facts={AirlineFacts}
      summary={<SummaryTiles tiles={tiles(data.rows)} />}
      footnote={footnote(data)}
      openId={openId}
      onOpen={onOpen}
    />
  );
}
