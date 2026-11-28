import { describe, expect, it } from "vitest";
import { arbitrate, arbitratePunishment, aggregateBudget } from "./arbitrate";
import type { Preference } from "./types";

function pref(partial: Partial<Preference> & Pick<Preference, "player_id">): Preference {
  return {
    budget: "low",
    spicy: "1",
    distance: "on_campus",
    blacklist: [],
    secret_wish: null,
    submitted_at: new Date().toISOString(),
    ...partial,
  };
}

describe("aggregateBudget", () => {
  it("uses intersection when possible", () => {
    const result = aggregateBudget([
      pref({ player_id: "a", budget: "low" }),
      pref({ player_id: "b", budget: "low" }),
    ]);
    expect(result).toBe("low");
  });
});

describe("arbitrate", () => {
  it("returns a winner from the shop pool", () => {
    const result = arbitrate([
      pref({ player_id: "a" }),
      pref({ player_id: "b", spicy: "2" }),
    ]);
    expect(result.winner.id).toBeTruthy();
    expect(result.displayScore).toBeGreaterThanOrEqual(60);
    expect(result.displayScore).toBeLessThanOrEqual(98);
    expect(result.top3.length).toBeGreaterThan(0);
  });

  it("excludes first round shop on round 2", () => {
    const prefs = [pref({ player_id: "a" }), pref({ player_id: "b" })];
    const r1 = arbitrate(prefs, 1);
    const r2 = arbitrate(prefs, 2, { excludeShopIds: [r1.winner.id] });
    expect(r2.winner.id).not.toBe(r1.winner.id);
  });
});

describe("arbitratePunishment", () => {
  it("returns punishment shop", () => {
    const result = arbitratePunishment();
    expect(result.winner.is_punishment_fallback).toBe(true);
    expect(result.round).toBe("fallback");
  });
});
