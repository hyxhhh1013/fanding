import { describe, expect, it } from "vitest";
import { evaluateRevealTap, minTapRequired } from "./reveal-tap";

describe("minTapRequired", () => {
  it("requires 2 when room has enough players", () => {
    expect(minTapRequired(4)).toBe(2);
  });

  it("requires 1 when only one player", () => {
    expect(minTapRequired(1)).toBe(1);
  });
});

describe("evaluateRevealTap", () => {
  const startedAt = new Date("2026-06-14T12:00:00.000Z").toISOString();

  it("is not ready before anyone taps", () => {
    const result = evaluateRevealTap({
      tapCount: 0,
      playerCount: 4,
      startedAt: null,
    });
    expect(result.canReveal).toBe(false);
  });

  it("is ready when two players tap during window", () => {
    const result = evaluateRevealTap({
      tapCount: 2,
      playerCount: 4,
      startedAt,
      nowMs: new Date("2026-06-14T12:00:02.000Z").getTime(),
    });
    expect(result.canReveal).toBe(true);
    expect(result.perfect).toBe(false);
  });

  it("marks perfect when everyone taps", () => {
    const result = evaluateRevealTap({
      tapCount: 4,
      playerCount: 4,
      startedAt,
      nowMs: new Date("2026-06-14T12:00:03.000Z").getTime(),
    });
    expect(result.canReveal).toBe(true);
    expect(result.perfect).toBe(true);
  });

  it("is not ready after window with only one tap", () => {
    const result = evaluateRevealTap({
      tapCount: 1,
      playerCount: 4,
      startedAt,
      nowMs: new Date("2026-06-14T12:00:06.000Z").getTime(),
    });
    expect(result.canReveal).toBe(false);
  });
});
