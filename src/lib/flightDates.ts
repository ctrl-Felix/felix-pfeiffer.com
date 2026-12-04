export const maxDaysAhead = 330;
export const maxStayDays = 30;

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function londonToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function isRealDate(date: string) {
  if (!isoDate.test(date)) return false;
  const value = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(value.getTime()) && value.toISOString().slice(0, 10) === date;
}

export function validateDates(departure: string, returning: string, today = londonToday()) {
  if (!isRealDate(departure) || !isRealDate(returning)) return "Choose a departure and a return date.";
  if (departure < today) return "The departure date is in the past.";
  if (departure > addDays(today, maxDaysAhead)) return `Choose a departure within the next ${maxDaysAhead} days.`;
  if (returning < departure) return "The return date is before the departure date.";
  if (returning > addDays(departure, maxStayDays)) return `Trips can be at most ${maxStayDays} days long.`;
  return null;
}

export function validateDayTripStart(start: string, today = londonToday()) {
  if (!isRealDate(start)) return "Choose a date.";
  if (start < today) return "The date is in the past.";
  if (start > addDays(today, maxDaysAhead)) return `Choose a date within the next ${maxDaysAhead} days.`;
  return null;
}
