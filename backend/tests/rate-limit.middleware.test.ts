import assert from "node:assert/strict";
import test from "node:test";
import { rateLimit } from "../src/middleware/rate-limit.middleware";

test("rate limiter blocks requests after configured max", () => {
  const middleware = rateLimit({ windowMs: 60_000, max: 1, keyPrefix: "test" });
  const req = { ip: "127.0.0.200", socket: {} };
  const res = {};
  let errors = 0;
  let passes = 0;
  const next = (error?: unknown) => {
    if (error) {
      errors += 1;
    } else {
      passes += 1;
    }
  };

  middleware(req as never, res as never, next);
  middleware(req as never, res as never, next);

  assert.equal(passes, 1);
  assert.equal(errors, 1);
});
