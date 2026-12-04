import assert from "node:assert/strict";
import { test } from "node:test";
import { securityCompanies } from "../data/cyber";
import { buildCyberDashboard, buildCyberRow } from "./cyberDashboard";
import type { Quote } from "./marketData";

const quote = (symbol: string, currency: string, price: number, history = [price]): Quote => ({
  symbol,
  currency,
  price,
  previousClose: history.at(-2) ?? null,
  yearAgo: history[0],
  yearHigh: Math.max(...history),
  yearLow: Math.min(...history),
  time: 1,
  history,
});

const company = (id: string) => securityCompanies.find((item) => item.id === id)!;

test("every company has a unique id and symbol and sane reported figures", () => {
  assert.equal(new Set(securityCompanies.map((item) => item.id)).size, securityCompanies.length);
  assert.equal(new Set(securityCompanies.map((item) => item.symbol)).size, securityCompanies.length);
  for (const item of securityCompanies) {
    assert.ok(item.revenue > item.grossProfit && item.grossProfit > item.operatingIncome, item.id);
    assert.ok(item.revenuePrior > 0 && item.sharesMillions > 0, item.id);
    assert.ok(Math.abs(item.freeCashFlow) < item.revenue, item.id);
    assert.match(item.published, /^\d{4}-\d{2}$/);
    assert.match(item.sharesAsOf, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(item.source, /^https:\/\//);
  }
});

test("a row combines reported figures with the live price", () => {
  const row = buildCyberRow(company("fortinet"), quote("FTNT", "USD", 100, [80, 98, 100]));
  assert.equal(row.revenueGrowth, 14.2);
  assert.equal(row.freeCashFlowMargin, 32.5);
  assert.equal(row.ruleOf40, 46.7);
  assert.equal(row.grossMargin, 80.5);
  assert.equal(row.marketCap, 74_310);
  assert.equal(row.priceToSales, 10.9);
  assert.equal(row.priceToEarnings, 40.1);
  assert.equal(row.yearChange, 25);
  assert.equal(row.dayChange, 2);
});

test("losses leave the price to earnings ratio empty", () => {
  const row = buildCyberRow(company("crowdstrike"), quote("CRWD", "USD", 400));
  assert.ok(row.operatingMargin < 0);
  assert.ok(row.marketCap);
  assert.equal(row.priceToEarnings, null);
});

test("missing prices leave the live KPIs empty", () => {
  const dashboard = buildCyberDashboard({});
  assert.equal(dashboard.pricesLive, false);
  assert.equal(dashboard.rows.length, securityCompanies.length);
  for (const row of dashboard.rows) {
    assert.equal(row.marketCap, null);
    assert.equal(row.priceToSales, null);
  }
});
