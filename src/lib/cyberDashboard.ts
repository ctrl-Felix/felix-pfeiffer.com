import { securityCompanies, type SecurityCompany } from "@/data/cyber";
import { priceFields, percent, round, type PriceFields } from "./listedPrice";
import { fetchQuotes, type Quote } from "./marketData";

export type CyberRow = SecurityCompany &
  PriceFields & {
    revenueGrowth: number;
    grossMargin: number;
    operatingMargin: number;
    netMargin: number;
    freeCashFlowMargin: number;
    ruleOf40: number;
    marketCap: number | null;
    priceToSales: number | null;
    priceToEarnings: number | null;
  };

export type CyberDashboard = { rows: CyberRow[]; pricesLive: boolean; generated: string };

export function buildCyberRow(company: SecurityCompany, quote: Quote | undefined): CyberRow {
  const prices = priceFields(quote);
  const marketCap = prices.price !== null && prices.priceCurrency === "USD" ? round(prices.price * company.sharesMillions, 0) : null;
  const revenueGrowth = percent(company.revenue - company.revenuePrior, company.revenuePrior);
  const freeCashFlowMargin = percent(company.freeCashFlow, company.revenue);
  return {
    ...company,
    ...prices,
    revenueGrowth,
    grossMargin: percent(company.grossProfit, company.revenue),
    operatingMargin: percent(company.operatingIncome, company.revenue),
    netMargin: percent(company.netIncome, company.revenue),
    freeCashFlowMargin,
    ruleOf40: round(revenueGrowth + freeCashFlowMargin, 1),
    marketCap,
    priceToSales: marketCap === null ? null : round(marketCap / company.revenue, 1),
    priceToEarnings: marketCap !== null && company.netIncome > 0 ? round(marketCap / company.netIncome, 1) : null,
  };
}

export function buildCyberDashboard(quotes: Record<string, Quote>, now = new Date()): CyberDashboard {
  const rows = securityCompanies.map((company) => buildCyberRow(company, quotes[company.symbol]));
  return { rows, pricesLive: rows.some((row) => row.price !== null), generated: now.toISOString() };
}

export async function cyberDashboard(fetcher: typeof fetch = fetch) {
  const quotes = await fetchQuotes(securityCompanies.map((company) => company.symbol), fetcher);
  return buildCyberDashboard(quotes);
}
