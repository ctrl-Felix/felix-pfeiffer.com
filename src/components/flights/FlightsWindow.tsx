"use client";

import { useWindow } from "@/components/windows/context";
import TrafficLights from "@/components/windows/TrafficLights";
import FlightsTool from "@/components/tools/FlightsTool";

export default function FlightsWindow() {
  const { dragProps } = useWindow();
  return (
    <div className="@container flex h-full flex-col bg-[#f5f5f7]/90 text-[#1d1d1f]">
      <div className="grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-black/10 px-4" {...dragProps}>
        <TrafficLights />
        <h1 className="truncate text-[13px] font-semibold">Cheap Flights from London</h1>
        <span />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <FlightsTool />
      </div>
    </div>
  );
}
