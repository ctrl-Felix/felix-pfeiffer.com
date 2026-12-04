import { changeTone, formatPrice, formatSigned, type DashboardRow } from "./formats";

export default function Movers<Row extends DashboardRow>({ rows, onOpen }: { rows: Row[]; onOpen: (id: string) => void }) {
  const list = [...rows].sort((a, b) => (b.dayChange ?? -Infinity) - (a.dayChange ?? -Infinity));
  return (
    <ul className="space-y-0.5">
      {list.map((row) => (
        <li key={row.id}>
          <button type="button" onClick={() => onOpen(row.id)} className="grid w-full grid-cols-[1fr_auto_3.5rem] items-center gap-2 rounded-md px-1.5 py-0.5 text-left text-[12px] hover:bg-black/5">
            <span className="truncate font-medium">{row.name}</span>
            <span className="tabular-nums text-black/60">{row.price !== null && row.priceCurrency ? formatPrice(row.price, row.priceCurrency) : "–"}</span>
            <span className={`text-right tabular-nums ${changeTone(row.dayChange)}`}>{row.dayChange === null ? "–" : formatSigned(row.dayChange)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
