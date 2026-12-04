"use client";

import { useEffect, useRef, useState } from "react";
import { useWindow } from "@/components/windows/context";
import TrafficLights from "@/components/windows/TrafficLights";
import type { AviationDashboard as AviationData } from "@/lib/aviationDashboard";
import type { CyberDashboard as CyberData } from "@/lib/cyberDashboard";
import AviationDashboard from "./AviationDashboard";
import CyberDashboard from "./CyberDashboard";
import { sectorById } from "./sectors";
import SectorPicker from "./SectorPicker";
import { useSectorData, type SectorState } from "./useSectorData";

type ViewProps = { openId: string | null; onOpen: (id: string) => void };

function Status({ state }: { state: SectorState<unknown> }) {
  if (state.kind === "loading") return <p className="py-8 text-center text-sm text-black/45">Loading…</p>;
  return <p className="py-8 text-center text-sm text-[#c4281e]">The data could not be loaded.</p>;
}

function AviationView(props: ViewProps) {
  const state = useSectorData<AviationData>("/api/analyst/aviation");
  return state.kind === "done" ? <AviationDashboard data={state.data} {...props} /> : <Status state={state} />;
}

function CyberView(props: ViewProps) {
  const state = useSectorData<CyberData>("/api/analyst/cyber");
  return state.kind === "done" ? <CyberDashboard data={state.data} {...props} /> : <Status state={state} />;
}

const views: Record<string, (props: ViewProps) => React.ReactNode> = { aviation: AviationView, cyber: CyberView };

export default function AnalystWindow() {
  const { dragProps } = useWindow();
  const [sectorId, setSectorId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sector = sectorById(sectorId);
  const company = sector?.companies.find((item) => item.id === openId);
  const View = sector ? views[sector.id] : null;

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [sectorId, openId]);

  const pick = (id: string | null) => {
    setSectorId(id);
    setOpenId(null);
  };

  return (
    <div className="@container flex h-full flex-col bg-[#f5f5f7]/90 text-[#1d1d1f]">
      <div className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-black/10 px-4" {...dragProps}>
        <div className="flex min-w-0 items-center gap-3">
          <TrafficLights />
          {sector && (
            <button type="button" onClick={() => (company ? setOpenId(null) : pick(null))} className="truncate rounded-md px-1.5 py-0.5 text-[13px] text-[#0a6cf0] hover:bg-black/5">
              ‹ {company ? sector.title : "Sectors"}
            </button>
          )}
        </div>
        <h1 className="truncate text-[13px] font-semibold">{company?.name ?? sector?.title ?? "Financial Analyst"}</h1>
        <span />
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto p-4">
        {View ? <View openId={company ? openId : null} onOpen={setOpenId} /> : <SectorPicker onPick={pick} />}
      </div>
    </div>
  );
}
