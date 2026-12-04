import { fetchSeries, isChartRange, isListedSymbol } from "@/lib/priceSeries";
import { clientIp, overMinuteLimit } from "@/lib/rateLimit";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const symbol = params.get("symbol");
  const range = params.get("range");
  if (!isListedSymbol(symbol) || !isChartRange(range)) {
    return Response.json({ error: "Unknown symbol or range." }, { status: 400 });
  }
  if (overMinuteLimit("analyst-chart", clientIp(request), 40, 600)) {
    return Response.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }
  try {
    return Response.json(await fetchSeries(symbol, range), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "The chart could not be loaded. Please try again later." }, { status: 502 });
  }
}
