import assert from "node:assert/strict";
import { test } from "node:test";
import { secondsUntilAllowed, tooMany } from "./rateLimit";

test("tooMany allows the limit and blocks beyond it per key", () => {
  assert.equal(tooMany("test", "a", 2, 60_000), false);
  assert.equal(tooMany("test", "a", 2, 60_000), false);
  assert.equal(tooMany("test", "a", 2, 60_000), true);
  assert.equal(tooMany("test", "b", 2, 60_000), false);
  assert.equal(tooMany("other", "a", 2, 60_000), false);
});

test("secondsUntilAllowed says when the next request fits the limit", () => {
  const now = Date.now();
  assert.equal(secondsUntilAllowed("wait", "a", 2, 60_000, now), 0);
  tooMany("wait", "a", 2, 60_000);
  assert.equal(secondsUntilAllowed("wait", "a", 2, 60_000, now), 0);
  tooMany("wait", "a", 2, 60_000);
  assert.equal(secondsUntilAllowed("wait", "a", 2, 60_000, now), 60);
  assert.equal(secondsUntilAllowed("wait", "a", 2, 60_000, now + 45_000), 15);
  assert.equal(secondsUntilAllowed("wait", "a", 2, 60_000, now + 60_000), 0);
});
