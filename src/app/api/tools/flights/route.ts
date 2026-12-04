import { validateDates } from "@/lib/flightDates";
import { findDayTrips, FlightsUnavailable, searchTrips } from "@/lib/flights";
import { lookupFailed } from "@/lib/lookupRoute";
import { clientIp, overMinuteLimit } from "@/lib/rateLimit";

export async function GET(request: Request) {
  if (overMinuteLimit("flights", clientIp(request), 10, 60)) return lookupFailed("Too many searches. Try again in a minute.", 429);
  const params = new URL(request.url).searchParams;
  const departure = params.get("departure");
  const returning = params.get("return");
  try {
    if (departure === null && returning === null) return Response.json(await findDayTrips(), { headers: { "Cache-Control": "no-store" } });
    const invalid = validateDates(departure ?? "", returning ?? "");
    if (invalid) return lookupFailed(invalid, 400);
    return Response.json(await searchTrips(departure!, returning!), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof FlightsUnavailable) return lookupFailed("Flight prices are not available right now.", 503);
    return lookupFailed("The search failed. Please try again later.", 502);
  }
}
