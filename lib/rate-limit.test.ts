import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  enforceRateLimit,
  getClientIp,
  resetRateLimitsForTest,
} from "./rate-limit";

function makeReq(headers: Record<string, string> = {}): Request {
  return new Request("https://eat.hyxhhh.site/api/v1/rooms", { headers });
}

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("extracts client IP preferring x-real-ip over x-forwarded-for", () => {
    expect(
      getClientIp(
        makeReq({
          "x-real-ip": "1.2.3.4",
          "x-forwarded-for": "5.6.7.8, 9.10.11.12",
        }),
      ),
    ).toBe("1.2.3.4");
    expect(
      getClientIp(makeReq({ "x-forwarded-for": "5.6.7.8, 9.10.11.12" })),
    ).toBe("5.6.7.8");
    expect(getClientIp(makeReq())).toBe("unknown");
  });

  it("enforces sliding window limit per IP and recovers after window", () => {
    const reqA = makeReq({ "x-real-ip": "10.0.0.1" });
    const reqB = makeReq({ "x-real-ip": "10.0.0.2" });
    const opts = { scope: "test:create", limit: 2, windowMs: 10_000 };

    expect(checkRateLimit(reqA, opts, 1_000).allowed).toBe(true);
    expect(checkRateLimit(reqA, opts, 2_000).allowed).toBe(true);

    const blocked = checkRateLimit(reqA, opts, 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(8);

    // Different IP is unaffected
    expect(checkRateLimit(reqB, opts, 3_000).allowed).toBe(true);

    // Recovers after window slides past first request (1_000 + 10_000)
    expect(checkRateLimit(reqA, opts, 11_001).allowed).toBe(true);
  });

  it("returns 429 response with Retry-After header when exceeded", () => {
    const req = makeReq({ "x-real-ip": "10.0.0.9" });
    const opts = { scope: "test:enforce", limit: 1, windowMs: 60_000 };

    expect(enforceRateLimit(req, opts)).toBeNull();
    const res = enforceRateLimit(req, opts);
    expect(res?.status).toBe(429);
    expect(Number(res?.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
