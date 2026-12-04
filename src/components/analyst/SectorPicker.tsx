import { sectors } from "./sectors";

function PlaneGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
    </svg>
  );
}

function ShieldGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
      <path d="M12 2 4 5v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V5zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4z" />
    </svg>
  );
}

const looks: Record<string, { Glyph: () => React.ReactNode; gradient: string }> = {
  aviation: { Glyph: PlaneGlyph, gradient: "from-[#3d8bff] to-[#0a4fc4]" },
  cyber: { Glyph: ShieldGlyph, gradient: "from-[#34c38f] to-[#0b7a52]" },
};

export default function SectorPicker({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="mx-auto max-w-xl">
      <h2 className="text-lg font-semibold">Choose a sector</h2>
      <p className="mt-0.5 text-[13px] text-black/55">Compare listed companies on their latest annual figures and live share prices.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {sectors.map((sector) => {
          const { Glyph, gradient } = looks[sector.id];
          return (
            <button
              key={sector.id}
              type="button"
              onClick={() => onPick(sector.id)}
              className="flex items-start gap-3 rounded-xl bg-white/85 p-4 text-left shadow-[0_0_0_0.5px_rgba(0,0,0,0.08)] transition hover:bg-white hover:shadow-[0_2px_10px_rgba(0,0,0,0.08)]"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b ${gradient} text-white`}>
                <Glyph />
              </span>
              <span>
                <span className="block text-[15px] font-semibold">{sector.name}</span>
                <span className="block text-xs text-black/55">{sector.count}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-black/40">More sectors will follow.</p>
    </div>
  );
}
