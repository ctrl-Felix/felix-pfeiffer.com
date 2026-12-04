import { changeTone, formatPrice, formatSigned, ranked, type DashboardRow, type Metric } from "./formats";
import Sparkline from "./Sparkline";


type Props<Row extends DashboardRow> = {
  rows: Row[];
  metrics: Metric<Row>[];
  metric: Metric<Row>;
  caption: (row: Row) => string;
  nameHeading: string;
  onMetric: (id: string) => void;
  onOpen: (id: string) => void;
};

export default function KpiTable<Row extends DashboardRow>({ rows, metrics, metric, caption, nameHeading, onMetric, onOpen }: Props<Row>) {
  const list = ranked(rows, metric);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12px]" style={{ minWidth: 320 + metrics.length * 60 }}>
        <thead>
          <tr className="text-left text-[11px] text-black/50">
            <th className="sticky left-0 bg-[#fbfbfd] px-2 py-1.5 font-medium">{nameHeading}</th>
            <th className="px-2 py-1.5 text-right font-medium">Price</th>
            <th className="px-2 py-1.5 text-right font-medium">1D</th>
            <th className="px-2 py-1.5 font-medium">1Y trend</th>
            {metrics.map((item) => (
              <th key={item.id} className="px-2 py-1.5 text-right font-medium">
                <button type="button" onClick={() => onMetric(item.id)} className={`whitespace-nowrap hover:text-black ${item.id === metric.id ? "font-semibold text-[#0a6cf0]" : ""}`}>
                  {item.short}
                  {item.id === metric.id ? (item.lowerIsBetter ? " ▲" : " ▼") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((row) => (
            <tr key={row.id} onClick={() => onOpen(row.id)} className="cursor-pointer border-t border-black/8 hover:bg-black/4">
              <th scope="row" className="sticky left-0 bg-[#fbfbfd] px-2 py-1.5 text-left font-medium">
                <button type="button" className="block whitespace-nowrap text-left hover:underline">
                  {row.name}
                </button>
                <span className="block text-[10px] font-normal text-black/45">{caption(row)}</span>
              </th>
              <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{row.price !== null && row.priceCurrency ? formatPrice(row.price, row.priceCurrency) : "–"}</td>
              <td className={`px-2 py-1.5 text-right tabular-nums ${changeTone(row.dayChange)}`}>{row.dayChange === null ? "–" : formatSigned(row.dayChange)}</td>
              <td className="px-2 py-1.5">
                <Sparkline values={row.history} />
              </td>
              {metrics.map((item) => {
                const value = item.value(row);
                return (
                  <td key={item.id} className={`whitespace-nowrap px-2 py-1.5 text-right tabular-nums ${item.id === "yearChange" ? changeTone(value) : ""} ${item.id === metric.id ? "font-semibold" : ""}`}>
                    {value === null ? <span className="text-black/35">n/a</span> : item.format(value)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
