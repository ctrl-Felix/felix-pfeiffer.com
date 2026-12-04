import type { CyberRow } from "@/lib/cyberDashboard";
import Fact, { SourceLink } from "./Fact";
import { formatMillions } from "./formats";

const usd = (value: number) => formatMillions(value, "USD");

export default function CyberFacts({ row }: { row: CyberRow }) {
  return (
    <div className="text-[12px]">
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
        <Fact label="Fiscal year" value={row.fiscalYear} />
        <Fact label="Revenue" value={usd(row.revenue)} />
        <Fact label="Prior year revenue" value={usd(row.revenuePrior)} />
        <Fact label="Gross profit" value={usd(row.grossProfit)} />
        <Fact label="Operating income (GAAP)" value={usd(row.operatingIncome)} />
        <Fact label="Net income (GAAP)" value={usd(row.netIncome)} />
        <Fact label="Free cash flow" value={usd(row.freeCashFlow)} />
        <Fact label="Shares, quarter average" value={`${row.sharesMillions.toLocaleString("en-GB")}m`} />
        <Fact label="Quarter ending" value={row.sharesAsOf} />
      </dl>
      {row.note && <p className="mt-2 text-black/60">{row.note}</p>}
      <SourceLink href={row.source} published={row.published} />
    </div>
  );
}
