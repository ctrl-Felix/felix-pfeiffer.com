import { addDays } from "./flightDates";
import { createLimiter, FlightsRateLimited, type Limiter } from "./flightLimiter";
import { readSecret } from "./secrets";

export type Trip = {
  destination: string;
  city: string;
  country: string | null;
  destinationAirport: string | null;
  originAirport: string | null;
  airline: string;
  airlineName: string | null;
  price: number;
  departureAt: string;
  returnAt: string;
  transfers: number;
  returnTransfers: number;
  link: string;
};

export type TripSearch = { departure: string; return: string; currency: "GBP"; affiliate: boolean; trips: Trip[] };

export type DayTrips = { start: string; currency: "GBP"; affiliate: boolean; days: { date: string; trip: Trip | null }[] };

export type Fare = Omit<Trip, "city" | "country" | "airlineName"> & { durationTo: number | null };

type Fetcher = typeof fetch;

export type Source = { fetcher: Fetcher; token?: string; marker?: string; limiter?: Limiter };

type Names = { cities: Map<string, { name: string; country: string | null }>; airlines: Map<string, string> };

export class FlightsUnavailable extends Error {}

export const origin = "LON";
export const dayTripCount = 7;
export const upstreamLimitPerMinute = 600;
const apiBase = "https://api.travelpayouts.com";
const bookingHost = "www.aviasales.com";
const minGroundMinutes = 4 * 60;
const fareTtlMs = 12 * 60 * 60_000;
const maxCachedQueries = 2000;
const namesTtlMs = 24 * 60 * 60_000;
const searchResults = 20;
const timeoutMs = 8000;

const fareCache = new Map<string, { expires: number; fares: Fare[] }>();
const inFlight = new Map<string, Promise<Fare[]>>();
const upstreamLimiter = createLimiter(upstreamLimitPerMinute, 60_000);
let namesCache: { expires: number; names: Promise<Names> } | null = null;

const iataCode = /^[A-Z0-9]{2,3}$/;
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

const isString = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isCount = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0);

export function bookingLink(path: unknown, fallback: { destination: string; departureAt: string; returnAt: string }, marker?: string) {
  const ddmm = (value: string) => `${value.slice(8, 10)}${value.slice(5, 7)}`;
  const built = `/search/${origin}${ddmm(fallback.departureAt)}${fallback.destination}${ddmm(fallback.returnAt)}1`;
  const relative = isString(path) && path.startsWith("/") && !path.startsWith("//") ? path : built;
  const url = new URL(relative, `https://${bookingHost}`);
  if (url.host !== bookingHost) return `https://${bookingHost}${built}`;
  if (marker) url.searchParams.set("marker", marker);
  return url.toString();
}

export function parseFares(body: unknown, marker?: string): Fare[] {
  const data = (body as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((entry): Fare[] => {
    const item = entry as Record<string, unknown>;
    const destination = item.destination;
    if (!isString(destination) || !iataCode.test(destination)) return [];
    if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) return [];
    if (!isString(item.departure_at) || !timestamp.test(item.departure_at)) return [];
    if (!isString(item.return_at) || !timestamp.test(item.return_at)) return [];
    const departureAt = item.departure_at;
    const returnAt = item.return_at;
    return [
      {
        destination,
        destinationAirport: isString(item.destination_airport) ? item.destination_airport : null,
        originAirport: isString(item.origin_airport) ? item.origin_airport : null,
        airline: isString(item.airline) ? item.airline : "",
        price: Math.round(item.price),
        departureAt,
        returnAt,
        transfers: isCount(item.transfers),
        returnTransfers: isCount(item.return_transfers),
        link: bookingLink(item.link, { destination, departureAt, returnAt }, marker),
        durationTo: typeof item.duration_to === "number" && item.duration_to > 0 ? item.duration_to : null,
      },
    ];
  });
}

export function groundMinutes(fare: Fare) {
  const departure = Date.parse(fare.departureAt);
  const back = Date.parse(fare.returnAt);
  if (!Number.isFinite(departure) || !Number.isFinite(back)) return null;
  const flight = fare.durationTo ?? 2 * 60;
  return (back - departure) / 60_000 - flight;
}

export function cheapestPerDestination(fares: Fare[], departure: string, returning: string) {
  const best = new Map<string, Fare>();
  for (const fare of fares) {
    if (!fare.departureAt.startsWith(departure) || !fare.returnAt.startsWith(returning)) continue;
    const current = best.get(fare.destination);
    if (!current || fare.price < current.price) best.set(fare.destination, fare);
  }
  return [...best.values()].sort((a, b) => a.price - b.price).slice(0, searchResults);
}

export function cheapestDayTrip(fares: Fare[], date: string) {
  return (
    fares
      .filter((fare) => fare.departureAt.startsWith(date) && fare.returnAt.startsWith(date))
      .filter((fare) => (groundMinutes(fare) ?? 0) >= minGroundMinutes)
      .sort((a, b) => a.price - b.price)[0] ?? null
  );
}

type Query = { departure: string; returning: string; dayTrip: boolean };

type Api = Source & { token: string; limiter: Limiter };

const queryKey = ({ departure, returning, dayTrip }: Query) => `${departure}|${returning}|${dayTrip}`;

function cachedFares(key: string) {
  const hit = fareCache.get(key);
  return hit && hit.expires > Date.now() ? hit.fares : null;
}

async function requestFares({ fetcher, token, marker, limiter }: Api, { departure, returning, dayTrip }: Query) {
  const query = new URLSearchParams({
    origin,
    departure_at: departure,
    return_at: returning,
    one_way: "false",
    direct: String(dayTrip),
    unique: String(!dayTrip),
    sorting: "price",
    currency: "gbp",
    limit: "100",
    page: "1",
  });
  const response = await fetcher(`${apiBase}/aviasales/v3/prices_for_dates?${query}`, {
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
    headers: { Accept: "application/json", "X-Access-Token": token },
  });
  limiter.observe(response.status, response.headers);
  if (!response.ok) throw new Error(`${response.status}`);
  const fares = parseFares(await response.json(), marker);
  if (fareCache.size > maxCachedQueries) fareCache.clear();
  fareCache.set(queryKey({ departure, returning, dayTrip }), { expires: Date.now() + fareTtlMs, fares });
  return fares;
}

function loadFares(api: Api, queries: Query[]) {
  const missing = new Set(queries.map(queryKey).filter((key) => !cachedFares(key) && !inFlight.has(key)));
  api.limiter.reserve(missing.size);
  return queries.map((query) => {
    const key = queryKey(query);
    const hit = cachedFares(key);
    if (hit) return Promise.resolve(hit);
    const pending = inFlight.get(key);
    if (pending) return pending;
    const request = requestFares(api, query).finally(() => inFlight.delete(key));
    inFlight.set(key, request);
    return request;
  });
}

export function parseNames(cities: unknown, airlines: unknown): Names {
  const names: Names = { cities: new Map(), airlines: new Map() };
  for (const city of Array.isArray(cities) ? cities : []) {
    const { code, name, country_code } = (city ?? {}) as Record<string, unknown>;
    if (isString(code) && isString(name)) names.cities.set(code, { name, country: isString(country_code) ? country_code : null });
  }
  for (const airline of Array.isArray(airlines) ? airlines : []) {
    const { code, name } = (airline ?? {}) as Record<string, unknown>;
    if (isString(code) && isString(name)) names.airlines.set(code, name);
  }
  return names;
}

async function fetchJson(fetcher: Fetcher, path: string) {
  const response = await fetcher(`${apiBase}${path}`, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

function loadNames(fetcher: Fetcher) {
  if (namesCache && namesCache.expires > Date.now()) return namesCache.names;
  const names = Promise.all([fetchJson(fetcher, "/data/en/cities.json"), fetchJson(fetcher, "/data/en/airlines.json")])
    .then(([cities, airlines]) => parseNames(cities, airlines))
    .catch(() => {
      namesCache = null;
      return parseNames([], []);
    });
  namesCache = { expires: Date.now() + namesTtlMs, names };
  return names;
}

export function withNames(fare: Fare, names: Names): Trip {
  const { destination, destinationAirport, originAirport, airline, price, departureAt, returnAt, transfers, returnTransfers, link } = fare;
  const city = names.cities.get(destination);
  return {
    destination,
    city: city?.name ?? destination,
    country: city?.country ?? null,
    destinationAirport,
    originAirport,
    airline,
    airlineName: names.airlines.get(airline) ?? null,
    price,
    departureAt,
    returnAt,
    transfers,
    returnTransfers,
    link,
  };
}

const defaultSource = (): Source => ({ fetcher: fetch, token: readSecret("TRAVELPAYOUTS_TOKEN"), marker: readSecret("TRAVELPAYOUTS_MARKER") });

function configured(source: Source): Api {
  if (!source.token) throw new FlightsUnavailable();
  return { ...source, token: source.token, limiter: source.limiter ?? upstreamLimiter };
}

export async function searchTrips(departure: string, returning: string, source = defaultSource()): Promise<TripSearch> {
  const api = configured(source);
  const [request] = loadFares(api, [{ departure, returning, dayTrip: false }]);
  const [fares, names] = await Promise.all([request, loadNames(api.fetcher)]);
  const trips = cheapestPerDestination(fares, departure, returning).map((fare) => withNames(fare, names));
  return { departure, return: returning, currency: "GBP", affiliate: Boolean(api.marker), trips };
}

export async function findDayTrips(start: string, source = defaultSource()): Promise<DayTrips> {
  const api = configured(source);
  const dates = Array.from({ length: dayTripCount }, (_, index) => addDays(start, index));
  const requests = loadFares(api, dates.map((date) => ({ departure: date, returning: date, dayTrip: true })));
  const [results, names] = await Promise.all([Promise.allSettled(requests), loadNames(api.fetcher)]);
  const limited = results.flatMap((result) => (result.status === "rejected" && result.reason instanceof FlightsRateLimited ? [result.reason] : []));
  if (limited.length) throw new FlightsRateLimited(Math.max(...limited.map((error) => error.retryAfter)));
  if (results.every((result) => result.status === "rejected")) throw new Error("all failed");
  const days = dates.map((date, index) => {
    const result = results[index];
    const fare = result.status === "fulfilled" ? cheapestDayTrip(result.value, date) : null;
    return { date, trip: fare ? withNames(fare, names) : null };
  });
  return { start, currency: "GBP", affiliate: Boolean(api.marker), days };
}
