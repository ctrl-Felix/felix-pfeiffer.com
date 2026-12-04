export class FlightsRateLimited extends Error {
  constructor(readonly retryAfter: number) {
    super("rate limited");
  }
}

export type Limiter = ReturnType<typeof createLimiter>;

const headerNumber = (headers: Headers, name: string) => {
  const value = Number(headers.get(name));
  return headers.has(name) && Number.isFinite(value) && value >= 0 ? value : null;
};

export function createLimiter(limit: number, windowMs: number, now = Date.now) {
  let windowStart = -Infinity;
  let used = 0;
  let blockedUntil = 0;

  const secondsUntil = (time: number) => Math.max(1, Math.ceil((time - now()) / 1000));

  return {
    reserve(count: number) {
      if (count <= 0) return;
      const time = now();
      if (time < blockedUntil) throw new FlightsRateLimited(secondsUntil(blockedUntil));
      if (time - windowStart >= windowMs) {
        windowStart = time;
        used = 0;
      }
      if (used + count > limit) throw new FlightsRateLimited(secondsUntil(windowStart + windowMs));
      used += count;
    },
    observe(status: number, headers: Headers) {
      const time = now();
      const remaining = headerNumber(headers, "x-rate-limit-remaining");
      const reset = headerNumber(headers, "x-rate-limit-reset");
      if (reset !== null) {
        windowStart = time + reset * 1000 - windowMs;
        if (remaining !== null) used = limit - remaining;
      }
      if (status === 429 || remaining === 0) blockedUntil = time + (reset ?? windowMs / 1000) * 1000;
      if (status === 429) throw new FlightsRateLimited(secondsUntil(blockedUntil));
    },
  };
}
