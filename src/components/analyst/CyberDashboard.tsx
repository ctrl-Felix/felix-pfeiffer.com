"use client";

import type { CyberRow, CyberDashboard as Dashboard } from "@/lib/cyberDashboard";
import CyberFacts from "./CyberFacts";
import { cyberMetrics } from "./cyberMetrics";
import { formatPercent, formatSigned, formatUsdMillions, priceNote } from "./formats";
import SectorDashboard from "./SectorDashboard";
import SummaryTiles, { sum } from "./SummaryTiles";

function tiles(rows: CyberRow[]) {
  const revenue = sum(rows.map((row) => row.revenue));
  const revenuePrior = sum(rows.map((row) => row.revenuePrior));
  const marketCap = sum(rows.map((row) => row.marketCap));
  const best = [...rows].sort((a, b) => b.ruleOf40 - a.ruleOf40)[0];
  return [
    { label: "Combined revenue", value: formatUsdMillions(revenue) },
    { label: "Combined revenue growth", value: revenuePrior ? formatSigned(((revenue - revenuePrior) / revenuePrior) * 100) : "n/a" },
    { label: "Best Rule of 40", value: best ? `${best.name} ${formatPercent(best.ruleOf40)}` : "n/a" },
    { label: "Combined market cap", value: marketCap ? formatUsdMillions(marketCap) : "n/a" },
  ];
}

function footnote(data: Dashboard) {
  return `Annual figures in USD from each company's latest full-year results (US GAAP). Free cash flow as each company defines it. Market cap uses the basic average share count of the last reported quarter. ${priceNote(data.pricesLive, data.generated)} Not investment advice.`;
}

export default function CyberDashboard({ data, openId, onOpen }: { data: Dashboard; openId: string | null; onOpen: (id: string) => void }) {
  return (
    <SectorDashboard
      rows={data.rows}
      pricesLive={data.pricesLive}
      metrics={cyberMetrics}
      initialMetric="ruleOf40"
      entity="company"
      peers="companies"
      tag={(row) => row.segment}
      Facts={CyberFacts}
      summary={<SummaryTiles tiles={tiles(data.rows)} />}
      footnote={footnote(data)}
      openId={openId}
      onOpen={onOpen}
    />
  );
}
