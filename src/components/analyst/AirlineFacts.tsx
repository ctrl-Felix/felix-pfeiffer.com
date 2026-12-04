import type { AirlineRow } from "@/lib/aviationDashboard";
import Fact, { SourceLink } from "./Fact";
import { formatMillions } from "./formats";

export default function AirlineFacts({ row }: { row: AirlineRow }) {
  return (
    <div className="text-[12px]">
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
        <Fact label="Fiscal year" value={row.fiscalYear} />
        <Fact label="Revenue" value={formatMillions(row.revenue, row.currency)} />
        <Fact label={row.operatingProfitLabel} value={formatMillions(row.operatingProfit, row.currency)} />
        <Fact label={row.netProfitLabel} value={row.netProfit === null ? "n/a" : formatMillions(row.netProfit, row.currency)} />
        <Fact label="Passengers" value={`${row.passengers.toFixed(1)}m`} />
        <Fact label="Load factor" value={row.loadFactor === null ? "n/a" : `${row.loadFactor}%`} />
        <Fact label="Shares" value={`${row.sharesMillions.toLocaleString("en-GB")}m`} />
        <Fact label="Share count date" value={row.sharesAsOf} />
      </dl>
      {row.note && <p className="mt-2 text-black/60">{row.note}</p>}
      <SourceLink href={row.source} published={row.published} />
    </div>
  );
}
