import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchSeries, isChartRange, isListedSymbol, parseSeries } from "./priceSeries";

const chart = (meta: Record<string, unknown>, timestamp: unknown[], close: unknown[]) => ({ chart: { result: [{ meta, timestamp, indicators: { quote: [{ close }] } }] } });

test("only dashboard symbols and known ranges are accepted", () => {
  assert.ok(isListedSymbol("LHA.DE"));
  assert.ok(isListedSymbol("CRWD"));
  assert.equal(isListedSymbol("AAPL"), false);
  assert.equal(isListedSymbol("../x"), false);
  assert.equal(isListedSymbol(null), false);
  assert.ok(isChartRange("5y"));
  assert.equal(isChartRange("max"), false);
  assert.equal(isChartRange("constructor"), false);
});

test("a chart response becomes a series without gaps", () => {
  const series = parseSeries("CRWD", "1mo", chart({ currency: "USD", chartPreviousClose: 400 }, [1, 2, 3, 4], [401, null, 405.5, 410]));
  assert.deepEqual(series, { symbol: "CRWD", range: "1mo", currency: "USD", previousClose: 400, points: [[1, 401], [3, 405.5], [4, 410]] });
});

test("pence are converted to pounds", () => {
  const series = parseSeries("EZJ.L", "1y", chart({ currency: "GBp", chartPreviousClose: 500 }, [1, 2], [480, 510]));
  assert.equal(series?.currency, "GBP");
  assert.equal(series?.previousClose, 5);
  assert.deepEqual(series?.points, [[1, 4.8], [2, 5.1]]);
});

test("broken responses are rejected", () => {
  assert.equal(parseSeries("X", "1y", null), null);
  assert.equal(parseSeries("X", "1y", chart({ currency: "USD" }, [1], [2])), null);
  assert.equal(parseSeries("X", "1y", chart({ regularMarketPrice: 1 }, [1, 2], [2, 3])), null);
});

test("the series request asks Yahoo for the range and its interval", async () => {
  let requested = "";
  const fetcher = (async (url: string) => {
    requested = url;
    return new Response(JSON.stringify(chart({ currency: "USD" }, [1, 2], [3, 4])));
  }) as unknown as typeof fetch;
  const series = await fetchSeries("NET", "5y", fetcher);
  assert.match(requested, /\/chart\/NET\?range=5y&interval=1wk$/);
  assert.equal(series.points.length, 2);
});
