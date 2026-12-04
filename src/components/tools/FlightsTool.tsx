"use client";

import { useEffect, useState } from "react";
import { addDays, londonToday, maxDaysAhead, maxStayDays } from "@/lib/flightDates";
import type { DayTrips, Trip, TripSearch } from "@/lib/flights";
import { Section, ToolAbout } from "./ui";

type Load<T> = { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; result: T };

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

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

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

function DayTripList({ state }: { state: Load<DayTrips> }) {
  if (state.kind === "loading") return <Loading label="Finding day trips…" />;
  if (state.kind === "error") return <Failed message={state.message} />;
  const { days, affiliate } = state.result;
  return (
    <div className="space-y-3">
      <Section title="Cheapest day trip per day">
        {days.map(({ date, trip }) =>
          trip ? (
            <TripRow key={date} trip={trip} affiliate={affiliate} date={date} />
          ) : (
            <div key={date} className="px-4 py-2.5 text-[13px]">
              <span className="block text-xs font-medium text-black/45">{dayLabel(date)}</span>
              <span className="text-black/45">No direct day trip found</span>
            </div>
          ),
        )}
      </Section>
      <Note affiliate={affiliate} />
    </div>
  );
}

function SearchResult({ state }: { state: Load<TripSearch> }) {
  if (state.kind === "loading") return <Loading label="Searching flights…" />;
  if (state.kind === "error") return <Failed message={state.message} />;
  const { trips, affiliate, departure } = state.result;
  const title = `Cheapest trips, ${dayLabel(departure)} to ${dayLabel(state.result.return)}`;
  return (
    <div className="space-y-3">
      <Section title={title}>
        {trips.length ? (
          trips.map((trip) => <TripRow key={trip.destination} trip={trip} affiliate={affiliate} />)
        ) : (
          <p className="px-4 py-3 text-[13px] text-black/55">No fares found for these dates. Try dates closer to today or a few days earlier or later.</p>
        )}
      </Section>
      <Note affiliate={affiliate} />
    </div>
  );
}

export default function FlightsTool() {
  const [today] = useState(londonToday);
  const [departure, setDeparture] = useState(() => addDays(today, 7));
  const [returning, setReturning] = useState(() => addDays(today, 9));
  const [dayTrips, setDayTrips] = useState<Load<DayTrips>>({ kind: "loading" });
  const [search, setSearch] = useState<Load<TripSearch> | null>(null);

  useEffect(() => {
    load<DayTrips>("/api/tools/flights")
      .then((result) => setDayTrips({ kind: "done", result }))
      .catch((error: unknown) => setDayTrips({ kind: "error", message: error instanceof Error ? error.message : "Something went wrong." }));
  }, []);

  function changeDeparture(value: string) {
    setDeparture(value);
    if (value && returning < value) setReturning(value);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSearch({ kind: "loading" });
    try {
      const query = new URLSearchParams({ departure, return: returning });
      setSearch({ kind: "done", result: await load<TripSearch>(`/api/tools/flights?${query}`) });
    } catch (error) {
      setSearch({ kind: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  }

  const input = "w-full rounded-lg bg-black/6 px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-[#0a84ff]";

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <label className="min-w-32 flex-1 text-xs text-black/55">
          Depart from London
          <input type="date" required value={departure} min={today} max={addDays(today, maxDaysAhead)} onChange={(event) => changeDeparture(event.target.value)} className={`${input} mt-1`} />
        </label>
        <label className="min-w-32 flex-1 text-xs text-black/55">
          Return
          <input type="date" required value={returning} min={departure || today} max={departure ? addDays(departure, maxStayDays) : undefined} onChange={(event) => setReturning(event.target.value)} className={`${input} mt-1`} />
        </label>
        <button type="submit" disabled={!departure || !returning || search?.kind === "loading"} className="rounded-lg bg-[#0a84ff] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-40">
          Search
        </button>
      </form>
      {search ? (
        <>
          <button type="button" onClick={() => setSearch(null)} className="text-[13px] text-[#0a84ff]">‹ Day trips</button>
          <SearchResult state={search} />
        </>
      ) : (
        <>
          <DayTripList state={dayTrips} />
          <ToolAbout toolId="flights" />
        </>
      )}
    </div>
  );
}
