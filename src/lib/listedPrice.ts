import type { Quote } from "./marketData";

export type PriceFields = {
  price: number | null;
  priceCurrency: string | null;
  dayChange: number | null;
  yearChange: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  priceTime: number | null;
  history: number[];
};

export const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;
export const percent = (part: number, whole: number) => round((part / whole) * 100, 1);

export function majorUnits(price: number, currency: string) {
  return currency === "GBp" || currency === "GBX" ? { price: price / 100, currency: "GBP" } : { price, currency };
}

function change(now: number, before: number | null) {
  return before ? round((now / before - 1) * 100, 1) : null;
}

const noPrice: PriceFields = { price: null, priceCurrency: null, dayChange: null, yearChange: null, yearHigh: null, yearLow: null, priceTime: null, history: [] };

export function priceFields(quote: Quote | undefined): PriceFields {
  if (!quote) return noPrice;
  const listed = majorUnits(quote.price, quote.currency);
  const scale = listed.price / quote.price;
  return {
    price: round(listed.price, 2),
    priceCurrency: listed.currency,
    dayChange: change(quote.price, quote.previousClose),
    yearChange: change(quote.price, quote.yearAgo),
    yearHigh: quote.yearHigh ? round(quote.yearHigh * scale, 2) : null,
    yearLow: quote.yearLow ? round(quote.yearLow * scale, 2) : null,
    priceTime: quote.time || null,
    history: quote.history.map((value) => round(value * scale, 2)),
  };
}
