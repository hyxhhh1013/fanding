import { describe, expect, it } from "vitest";
import {
  canFinalizeReactions,
  reactionSecondsLeft,
} from "./reactions";
import { REACTION_DURATION_MS } from "./constants";

describe("reactions", () => {
  it("counts down seconds left", () => {
    const start = new Date("2020-01-01T00:00:00.000Z").toISOString();
    const now = new Date("2020-01-01T00:00:02.000Z").getTime();
    const left = reactionSecondsLeft(start, now);
    expect(left).toBe(Math.ceil((REACTION_DURATION_MS - 2000) / 1000));
  });

  it("returns 0 when no start time", () => {
    expect(reactionSecondsLeft(null)).toBe(0);
  });

  it("finalizes when duration elapsed", () => {
    const start = new Date(Date.now() - REACTION_DURATION_MS - 100).toISOString();
    expect(
      canFinalizeReactions({
        startedAt: start,
        reactionCount: 1,
        playerCount: 4,
      }),
    ).toBe(true);
  });

  it("finalizes when all players reacted", () => {
    const start = new Date().toISOString();
    expect(
      canFinalizeReactions({
        startedAt: start,
        reactionCount: 3,
        playerCount: 3,
      }),
    ).toBe(true);
  });

  it("does not finalize early", () => {
    const start = new Date().toISOString();
    expect(
      canFinalizeReactions({
        startedAt: start,
        reactionCount: 1,
        playerCount: 4,
      }),
    ).toBe(false);
  });
});
