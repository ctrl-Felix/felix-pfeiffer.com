import assert from "node:assert/strict";
import { test } from "node:test";
import { createLimiter, FlightsRateLimited } from "./flightLimiter";

const clock = (start = 0) => {
  const state = { time: start };
  return { state, now: () => state.time };
};

const waitOf = (action: () => void) => {
  try {
    action();
  } catch (error) {
    if (error instanceof FlightsRateLimited) return error.retryAfter;
    throw error;
  }
  return 0;
};

test("the limiter allows the limit per window and tells how long to wait", () => {
  const { state, now } = clock();
  const limiter = createLimiter(10, 60_000, now);
  assert.equal(waitOf(() => limiter.reserve(7)), 0);
  state.time = 20_000;
  assert.equal(waitOf(() => limiter.reserve(4)), 40);
  assert.equal(waitOf(() => limiter.reserve(3)), 0);
  state.time = 60_000;
  assert.equal(waitOf(() => limiter.reserve(10)), 0);
});

test("the limiter follows the rate limit headers of the API", () => {
  const { state, now } = clock(1_000_000);
  const limiter = createLimiter(600, 60_000, now);
  limiter.reserve(1);
  limiter.observe(200, new Headers({ "x-rate-limit": "600", "x-rate-limit-remaining": "2", "x-rate-limit-reset": "12" }));
  assert.equal(waitOf(() => limiter.reserve(3)), 12);
  assert.equal(waitOf(() => limiter.reserve(2)), 0);
  state.time += 12_000;
  assert.equal(waitOf(() => limiter.reserve(5)), 0);
});

test("a 429 or an empty budget blocks until the reset", () => {
  const { state, now } = clock();
  const limiter = createLimiter(600, 60_000, now);
  assert.equal(waitOf(() => limiter.observe(200, new Headers({ "x-rate-limit-remaining": "0", "x-rate-limit-reset": "9" }))), 0);
  assert.equal(waitOf(() => limiter.reserve(1)), 9);
  state.time = 9_000;
  assert.equal(waitOf(() => limiter.reserve(1)), 0);
  assert.equal(waitOf(() => limiter.observe(429, new Headers())), 60);
  assert.equal(waitOf(() => limiter.reserve(1)), 60);
});
