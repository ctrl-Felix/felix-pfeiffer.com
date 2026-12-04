import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, londonToday, validateDates, validateDayTripStart } from "./flightDates";
import { createLimiter, FlightsRateLimited } from "./flightLimiter";
import { bookingLink, cheapestDayTrip, cheapestPerDestination, findDayTrips, FlightsUnavailable, parseFares, parseNames, searchTrips, withNames } from "./flights";

const ticket = (overrides: Record<string, unknown> = {}) => ({
  origin: "LON",
  destination: "BCN",
  origin_airport: "LGW",
  destination_airport: "BCN",
  price: 42.4,
  airline: "U2",
  flight_number: "8573",
  departure_at: "2026-12-10T06:30:00+00:00",
  return_at: "2026-12-10T21:10:00+01:00",
  transfers: 0,
  return_transfers: 0,
  duration: 260,
  duration_to: 125,
  duration_back: 135,
  link: "/search/LON1012BCN10121?t=U2",
  ...overrides,
});

test("londonToday and addDays work on calendar dates", () => {
  assert.equal(londonToday(new Date("2026-06-30T23:30:00Z")), "2026-07-01");
  assert.equal(londonToday(new Date("2026-12-31T23:30:00Z")), "2026-12-31");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
});

test("validateDates accepts real trips and rejects the rest", () => {
  const today = "2026-12-04";
  assert.equal(validateDates("2026-12-10", "2026-12-10", today), null);
  assert.equal(validateDates("2026-12-10", "2026-12-14", today), null);
  for (const [departure, returning] of [
    ["", ""],
    ["2026-12-1", "2026-12-14"],
    ["2026-02-30", "2026-03-02"],
    ["2026-13-01", "2026-13-02"],
    ["2026-12-03", "2026-12-05"],
    ["2026-12-10", "2026-12-09"],
    ["2026-12-10", "2027-01-20"],
    ["2027-12-01", "2027-12-02"],
  ]) {
    assert.ok(validateDates(departure, returning, today), `${departure} ${returning}`);
  }
});

test("validateDayTripStart accepts today up to the booking horizon", () => {
  assert.equal(validateDayTripStart("2026-12-04", "2026-12-04"), null);
  assert.ok(validateDayTripStart("2026-12-03", "2026-12-04"));
  assert.ok(validateDayTripStart("2027-12-04", "2026-12-04"));
  assert.ok(validateDayTripStart("soon", "2026-12-04"));
});

test("parseFares keeps valid tickets and drops broken ones", () => {
  const fares = parseFares({ data: [ticket(), ticket({ price: "cheap" }), ticket({ destination: "<x>" }), ticket({ return_at: null }), "junk"] });
  assert.equal(fares.length, 1);
  assert.deepEqual(fares[0], {
    destination: "BCN",
    destinationAirport: "BCN",
    originAirport: "LGW",
    airline: "U2",
    price: 42,
    departureAt: "2026-12-10T06:30:00+00:00",
    returnAt: "2026-12-10T21:10:00+01:00",
    transfers: 0,
    returnTransfers: 0,
    link: "https://www.aviasales.com/search/LON1012BCN10121?t=U2",
    durationTo: 125,
  });
  assert.deepEqual(parseFares({ success: false }), []);
  assert.deepEqual(parseFares(null), []);
});

test("bookingLink only points to Aviasales and adds the marker", () => {
  const route = { destination: "BCN", departureAt: "2026-12-10T06:30:00Z", returnAt: "2026-12-12T21:10:00Z" };
  assert.equal(bookingLink("/search/X?t=1", route, "123"), "https://www.aviasales.com/search/X?t=1&marker=123");
  assert.equal(bookingLink("/search/X?marker=999", route, "123"), "https://www.aviasales.com/search/X?marker=123");
  for (const evil of ["//evil.example/x", "https://evil.example/x", "javascript:alert(1)", undefined]) {
    assert.equal(bookingLink(evil, route), "https://www.aviasales.com/search/LON1012BCN12121");
  }
});

test("cheapestPerDestination keeps one fare per city on the chosen dates", () => {
  const fares = parseFares({
    data: [
      ticket({ price: 60 }),
      ticket({ price: 40, airline: "FR" }),
      ticket({ destination: "DUB", price: 30 }),
      ticket({ destination: "AMS", price: 10, departure_at: "2026-12-11T06:30:00+00:00" }),
    ],
  });
  const trips = cheapestPerDestination(fares, "2026-12-10", "2026-12-10");
  assert.deepEqual(trips.map((trip) => [trip.destination, trip.price, trip.airline]), [["DUB", 30, "U2"], ["BCN", 40, "FR"]]);
});

test("cheapestDayTrip needs a same day return with time at the destination", () => {
  const fares = parseFares({
    data: [
      ticket({ price: 20, return_at: "2026-12-10T09:30:00+01:00" }),
      ticket({ price: 25, return_at: "2026-12-11T09:30:00+01:00" }),
      ticket({ price: 50 }),
      ticket({ destination: "DUB", price: 45, duration_to: undefined, return_at: "2026-12-10T19:00:00+00:00" }),
    ],
  });
  assert.equal(cheapestDayTrip(fares, "2026-12-10")?.destination, "DUB");
  assert.equal(cheapestDayTrip(fares, "2026-12-11"), null);
});

test("withNames adds city, country and airline names", () => {
  const names = parseNames([{ code: "BCN", name: "Barcelona", country_code: "ES" }, { code: 5 }], [{ code: "U2", name: "easyJet" }]);
  const [fare] = parseFares({ data: [ticket()] });
  const trip = withNames(fare, names);
  assert.equal(trip.city, "Barcelona");
  assert.equal(trip.country, "ES");
  assert.equal(trip.airlineName, "easyJet");
  assert.equal("durationTo" in trip, false);
  assert.equal(withNames({ ...fare, destination: "XXX" }, names).city, "XXX");
});

function fakeApi(requests: string[], tickets: (url: URL) => unknown[], headers: Record<string, string> = {}, status = 200) {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.pathname === "/data/en/cities.json") return Response.json([{ code: "BCN", name: "Barcelona", country_code: "ES" }]);
    if (url.pathname === "/data/en/airlines.json") return Response.json([{ code: "U2", name: "easyJet" }]);
    requests.push(`${url.searchParams.get("departure_at")}|${url.searchParams.get("return_at")}`);
    assert.equal(new Headers(init?.headers).get("X-Access-Token"), "test-token");
    assert.equal(url.searchParams.get("token"), null);
    assert.equal(url.searchParams.get("origin"), "LON");
    if (status !== 200) return Response.json({ error: "limited" }, { status, headers });
    return Response.json({ success: true, currency: "gbp", data: tickets(url) }, { headers });
  }) as typeof fetch;
}

const sameDay = (url: URL) => {
  const date = url.searchParams.get("departure_at");
  return [ticket({ departure_at: `${date}T06:30:00+00:00`, return_at: `${date}T21:10:00+01:00` })];
};

test("searchTrips and findDayTrips need a token and send it in a header", async () => {
  await assert.rejects(searchTrips("2026-12-10", "2026-12-12", { fetcher: fakeApi([], () => []) }), FlightsUnavailable);
  await assert.rejects(findDayTrips("2026-12-10", { fetcher: fakeApi([], () => []) }), FlightsUnavailable);
  const requests: string[] = [];
  const search = await searchTrips("2026-12-20", "2026-12-22", {
    fetcher: fakeApi(requests, () => [ticket({ departure_at: "2026-12-20T06:30:00+00:00", return_at: "2026-12-22T21:10:00+01:00" })]),
    token: "test-token",
    marker: "123",
    limiter: createLimiter(600, 60_000),
  });
  assert.equal(search.trips[0].city, "Barcelona");
  assert.equal(search.trips[0].airlineName, "easyJet");
  assert.equal(search.affiliate, true);
  assert.match(search.trips[0].link, /marker=123$/);
  const days = await findDayTrips("2027-01-04", {
    fetcher: fakeApi(requests, (url) => {
      assert.equal(url.searchParams.get("return_at"), url.searchParams.get("departure_at"));
      assert.equal(url.searchParams.get("direct"), "true");
      return sameDay(url);
    }),
    token: "test-token",
    limiter: createLimiter(600, 60_000),
  });
  assert.equal(days.affiliate, false);
  assert.deepEqual(days.days.map((day) => day.date), ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"]);
  assert.ok(days.days.every((day) => day.trip?.city === "Barcelona"));
});

test("results are cached and identical searches share one request", async () => {
  const requests: string[] = [];
  const source = { fetcher: fakeApi(requests, sameDay), token: "test-token", limiter: createLimiter(600, 60_000) };
  await Promise.all([findDayTrips("2027-02-01", source), findDayTrips("2027-02-01", source), searchTrips("2027-02-03", "2027-02-03", source)]);
  assert.equal(requests.length, 8);
  await findDayTrips("2027-02-03", source);
  assert.equal(requests.length, 10);
  await searchTrips("2027-02-03", "2027-02-03", source);
  assert.equal(requests.length, 10);
});

test("searches wait for the upstream rate limit instead of calling", async () => {
  const requests: string[] = [];
  const limiter = createLimiter(10, 60_000);
  const source = { fetcher: fakeApi(requests, sameDay), token: "test-token", limiter };
  await findDayTrips("2027-03-01", source);
  await assert.rejects(findDayTrips("2027-03-10", source), (error) => error instanceof FlightsRateLimited && error.retryAfter > 0 && error.retryAfter <= 60);
  assert.equal(requests.length, 7);
  await findDayTrips("2027-03-01", source);
  assert.equal(requests.length, 7);
});

test("an upstream 429 or an empty budget pauses calls until the reset", async () => {
  const requests: string[] = [];
  const limiter = createLimiter(600, 60_000);
  const blocked = { fetcher: fakeApi(requests, sameDay, { "x-rate-limit-remaining": "0", "x-rate-limit-reset": "17" }, 429), token: "test-token", limiter };
  await assert.rejects(searchTrips("2027-04-01", "2027-04-03", blocked), (error) => error instanceof FlightsRateLimited && error.retryAfter === 17);
  await assert.rejects(searchTrips("2027-04-02", "2027-04-03", blocked), FlightsRateLimited);
  assert.equal(requests.length, 1);
});
