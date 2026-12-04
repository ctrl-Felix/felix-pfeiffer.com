import { validateDates, validateDayTripStart } from "@/lib/flightDates";
import { FlightsRateLimited } from "@/lib/flightLimiter";
import { findDayTrips, FlightsUnavailable, searchTrips } from "@/lib/flights";
import { lookupFailed } from "@/lib/lookupRoute";
import { clientIp, overMinuteLimit, secondsUntilAllowed } from "@/lib/rateLimit";

const bucket = "flights";
const perIp = 30;
const cached = { "Cache-Control": "public, max-age=43200" };

function limited(retryAfter: number) {
  return Response.json(
    { error: "Too many searches right now.", retryAfter },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } },
  );
}

async function answer(params: URLSearchParams) {
  const dayTrips = params.get("dayTrips");
  if (dayTrips !== null) {
    const invalid = validateDayTripStart(dayTrips);
    return invalid ? lookupFailed(invalid, 400) : Response.json(await findDayTrips(dayTrips), { headers: cached });
  }
  const departure = params.get("departure") ?? "";
  const returning = params.get("return") ?? "";
  const invalid = validateDates(departure, returning);
  return invalid ? lookupFailed(invalid, 400) : Response.json(await searchTrips(departure, returning), { headers: cached });
}

export async function GET(request: Request) {
  const ip = clientIp(request);
  if (overMinuteLimit(bucket, ip, perIp)) return limited(secondsUntilAllowed(bucket, ip, perIp, 60_000));
  try {
    return await answer(new URL(request.url).searchParams);
  } catch (error) {
    if (error instanceof FlightsRateLimited) return limited(error.retryAfter);
    if (error instanceof FlightsUnavailable) return lookupFailed("Flight prices are not available right now.", 503);
    return lookupFailed("The search failed. Please try again later.", 502);
  }
}
