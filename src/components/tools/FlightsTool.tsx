"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { addDays, londonToday, maxDaysAhead, maxStayDays } from "@/lib/flightDates";
import type { DayTrips, Trip, TripSearch } from "@/lib/flights";
import { Section, ToolAbout } from "./ui";

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

const countryName = (code: string | null) => {
  if (!code) return null;
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
};

const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const time = (iso: string) => iso.slice(11, 16);
const stops = (count: number) => (count === 0 ? "direct" : `${count} stop${count > 1 ? "s" : ""}`);
const pounds = (price: number) => `£${price.toLocaleString("en-GB")}`;

function TripRow({ trip, affiliate, date }: { trip: Trip; affiliate: boolean; date?: string }) {
  const country = countryName(trip.country);
  const airline = trip.airlineName ?? trip.airline;
  return (
    <a
      href={trip.link}
      target="_blank"
      rel={affiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
      className="flex items-center justify-between gap-4 px-4 py-2.5 text-[13px] hover:bg-black/4"
    >
      <span className="min-w-0">
        {date && <span className="block text-xs font-medium text-black/45">{dayLabel(date)}</span>}
        <span className="block truncate font-medium">
          {trip.city}
          {country && <span className="font-normal text-black/45"> · {country}</span>}
        </span>
        <span className="block truncate text-xs text-black/55">
          Out {time(trip.departureAt)}
          {trip.originAirport && ` from ${trip.originAirport}`}, {stops(trip.transfers)} · Back {time(trip.returnAt)}, {stops(trip.returnTransfers)}
          {airline && ` · ${airline}`}
        </span>
      </span>
      <span className="shrink-0 text-base font-semibold text-[#0a6cf0]">{pounds(trip.price)}</span>
    </a>
  );
}

function Note({ affiliate }: { affiliate: boolean }) {
  return (
    <p className="text-center text-[11px] text-black/40">
      Return prices per adult from London, found by Aviasales users in the last 48 hours. Check the final price before booking.
      {affiliate && " Booking links go to Aviasales, a partner of this site."} Searches are not stored.
    </p>
  );
}

function Loading({ label }: { label: string }) {
  return <p className="py-6 text-center text-sm text-black/45" role="status">{label}</p>;
}

function Failed({ message }: { message: string }) {
  return <p className="rounded-xl bg-[#ff3b30]/10 px-4 py-3 text-[13px] text-[#c4281e]" role="alert">{message}</p>;
}

function DayTripList({ result }: { result: DayTrips }) {
  return (
    <div className="space-y-3">
      <Section title={`Cheapest day trip per day from ${dayLabel(result.start)}`}>
        {result.days.map(({ date, trip }) =>
          trip ? (
            <TripRow key={date} trip={trip} affiliate={result.affiliate} date={date} />
          ) : (
            <div key={date} className="px-4 py-2.5 text-[13px]">
              <span className="block text-xs font-medium text-black/45">{dayLabel(date)}</span>
              <span className="text-black/45">No direct day trip found</span>
            </div>
          ),
        )}
      </Section>
      <Note affiliate={result.affiliate} />
    </div>
  );
}

function TripList({ result }: { result: TripSearch }) {
  return (
    <div className="space-y-3">
      <Section title={`Cheapest trips, ${dayLabel(result.departure)} to ${dayLabel(result.return)}`}>
        {result.trips.length ? (
          result.trips.map((trip) => <TripRow key={trip.destination} trip={trip} affiliate={result.affiliate} />)
        ) : (
          <p className="px-4 py-3 text-[13px] text-black/55">No fares found for these dates. Try dates closer to today or a few days earlier or later.</p>
        )}
      </Section>
      <Note affiliate={result.affiliate} />
    </div>
  );
}

function Countdown({ until, onDone }: { until: number; onDone: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (seconds === 0) onDone();
  }, [seconds, onDone]);

  return (
    <p className="rounded-xl bg-[#ff9500]/12 px-4 py-3 text-[13px] text-[#a35f00]" role="status" aria-live="polite">
      The search limit is reached. Your search runs automatically in {seconds} s.
    </p>
  );
}

type Mode = "trip" | "day";

type Result = { mode: "trip"; result: TripSearch } | { mode: "day"; result: DayTrips };

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "waiting"; until: number; mode: Mode; url: string }
  | ({ kind: "done" } & Result);

const answers = new Map<string, Result>();

class Limited extends Error {
  constructor(readonly retryAfter: number) {
    super("limited");
  }
}

async function fetchResult(mode: Mode, url: string): Promise<Result> {
  const cached = answers.get(url);
  if (cached) return cached;
  const response = await fetch(url);
  const data = await response.json();
  if (response.status === 429 && typeof data.retryAfter === "number") throw new Limited(data.retryAfter);
  if (!response.ok) throw new Error(data.error);
  const result = { mode, result: data } as Result;
  answers.set(url, result);
  return result;
}

export default function FlightsTool() {
  const [today] = useState(londonToday);
  const [mode, setMode] = useState<Mode>("trip");
  const [departure, setDeparture] = useState("");
  const [returning, setReturning] = useState("");
  const [dayStart, setDayStart] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const latest = useRef(0);

  const run = useCallback(async (runMode: Mode, url: string) => {
    const id = ++latest.current;
    setState({ kind: "loading" });
    try {
      const result = await fetchResult(runMode, url);
      if (id === latest.current) setState({ kind: "done", ...result });
    } catch (error) {
      if (id !== latest.current) return;
      if (error instanceof Limited) setState({ kind: "waiting", until: Date.now() + error.retryAfter * 1000, mode: runMode, url });
      else setState({ kind: "error", message: error instanceof Error && error.message ? error.message : "Something went wrong." });
    }
  }, []);

  const retry = useCallback(() => {
    if (state.kind === "waiting") run(state.mode, state.url);
  }, [state, run]);

  function changeDeparture(value: string) {
    setDeparture(value);
    if (value && (!returning || returning < value)) setReturning(value);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const query = mode === "trip" ? new URLSearchParams({ departure, return: returning }) : new URLSearchParams({ dayTrips: dayStart });
    run(mode, `/api/tools/flights?${query}`);
  }

  function switchMode(next: Mode) {
    latest.current++;
    setMode(next);
    setState({ kind: "idle" });
  }

  const input = "w-full rounded-lg bg-black/6 px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-[#0a84ff]";
  const ready = mode === "trip" ? Boolean(departure && returning) : Boolean(dayStart);
  const tab = (value: Mode, label: string) => (
    <button
      type="button"
      onClick={() => switchMode(value)}
      aria-pressed={mode === value}
      className={`flex-1 rounded-md px-3 py-1 text-[13px] ${mode === value ? "bg-white font-medium shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.08)]" : "text-black/60"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg bg-black/6 p-0.5">
        {tab("trip", "Return trip")}
        {tab("day", "Day trips")}
      </div>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        {mode === "trip" ? (
          <>
            <label className="min-w-32 flex-1 text-xs text-black/55">
              Depart from London
              <input type="date" required value={departure} min={today} max={addDays(today, maxDaysAhead)} onChange={(event) => changeDeparture(event.target.value)} className={`${input} mt-1`} />
            </label>
            <label className="min-w-32 flex-1 text-xs text-black/55">
              Return
              <input type="date" required value={returning} min={departure || today} max={departure ? addDays(departure, maxStayDays) : undefined} onChange={(event) => setReturning(event.target.value)} className={`${input} mt-1`} />
            </label>
          </>
        ) : (
          <label className="min-w-32 flex-1 text-xs text-black/55">
            First day
            <input type="date" required value={dayStart} min={today} max={addDays(today, maxDaysAhead)} onChange={(event) => setDayStart(event.target.value)} className={`${input} mt-1`} />
          </label>
        )}
        <button type="submit" disabled={!ready || state.kind === "loading" || state.kind === "waiting"} className="rounded-lg bg-[#0a84ff] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-40">
          Search
        </button>
      </form>
      {state.kind === "idle" && (
        <ToolAbout
          toolId="flights"
          intro={mode === "trip" ? "Choose when you leave London and when you come back to see the cheapest trips to anywhere." : "Choose a first day to see the cheapest direct day trip from London for each of the 7 days from then."}
        />
      )}
      {state.kind === "loading" && <Loading label="Searching flights…" />}
      {state.kind === "waiting" && <Countdown key={state.until} until={state.until} onDone={retry} />}
      {state.kind === "error" && <Failed message={state.message} />}
      {state.kind === "done" && (state.mode === "trip" ? <TripList result={state.result} /> : <DayTripList result={state.result} />)}
    </div>
  );
}
