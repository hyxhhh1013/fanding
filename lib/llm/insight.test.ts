import { beforeEach, describe, expect, it, vi } from "vitest";
import * as deepseek from "./deepseek";
import {
  buildFallbackInsight,
  clearInsightCacheForTest,
  getRevealInsight,
  parseInsightJson,
} from "./insight";

describe("parseInsightJson", () => {
  it("parses valid deepseek payload", () => {
    const raw = JSON.stringify({
      verdict: "钱包和辣度都照顾到了。",
      tradeoffs: ["有人想省钱", "有人要重辣"],
      tips: ["现在出发排队少"],
    });
    const out = parseInsightJson(raw);
    expect(out?.source).toBe("deepseek");
    expect(out?.verdict).toContain("钱包");
    expect(out?.tradeoffs).toHaveLength(2);
  });

  it("rejects invalid json", () => {
    expect(parseInsightJson("not json")).toBeNull();
  });
});

describe("buildFallbackInsight", () => {
  it("returns template verdict when no api", () => {
    const room = {
      code: "ABCD",
      players: [
        {
          id: "p1",
          nickname: "阿农",
          avatar: "🍜",
          role: "captain" as const,
          is_host: true,
          veto_used: false,
          confirmed: false,
          joined_at: "",
          room_id: "r1",
        },
        {
          id: "p2",
          nickname: "室友",
          avatar: "🌶️",
          role: "picky" as const,
          is_host: false,
          veto_used: false,
          confirmed: false,
          joined_at: "",
          room_id: "r1",
        },
      ],
      preferences: {
        p1: {
          player_id: "p1",
          budget: "low",
          spicy: "0",
          distance: "on_campus",
          blacklist: [],
          submitted_at: "",
        },
        p2: {
          player_id: "p2",
          budget: "high",
          spicy: "2",
          distance: "walk_far",
          blacklist: ["noodles"],
          submitted_at: "",
        },
      },
    } as unknown as import("../types").Room;

    const reveal = {
      shop: {
        id: "s1",
        name: "测试店",
        price_band: "mid" as const,
        spicy_level: 1 as const,
        distance_tier: "dongmen" as const,
        tags: ["rice"],
        walk_minutes: 8,
        image_url: null,
        is_punishment_fallback: false,
        weight: 1,
      },
      score: 82,
      rarity: "R" as const,
      top3: [],
      reason: "",
      round: 1 as const,
    };

    const insight = buildFallbackInsight(room, reveal);
    expect(insight.source).toBe("fallback");
    expect(insight.verdict.length).toBeGreaterThan(0);
    expect(insight.tradeoffs.length).toBeGreaterThan(0);
  });
});

describe("getRevealInsight singleflight", () => {
  beforeEach(() => {
    clearInsightCacheForTest();
    vi.restoreAllMocks();
  });

  it("deduplicates concurrent requests for the same room reveal", async () => {
    const spy = vi.spyOn(deepseek, "chatCompletion").mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 25));
      return JSON.stringify({
        verdict: "全员一致通过。",
        tradeoffs: ["无明显分歧"],
        tips: ["趁热去吃"],
      });
    });

    const room = {
      code: "SYNC",
      players: [
        {
          id: "p1",
          nickname: "阿农",
          avatar: "🍜",
          role: "captain" as const,
          is_host: true,
          veto_used: false,
          confirmed: false,
          joined_at: "",
          room_id: "r1",
        },
      ],
      preferences: {
        p1: {
          player_id: "p1",
          budget: "mid" as const,
          spicy: "1" as const,
          distance: "dongmen" as const,
          blacklist: [],
          submitted_at: "",
        },
      },
      last_reveal: {
        shop: {
          id: "s1",
          name: "测试店",
          price_band: "mid" as const,
          spicy_level: 1 as const,
          distance_tier: "dongmen" as const,
          tags: ["rice"],
          walk_minutes: 8,
          image_url: null,
          is_punishment_fallback: false,
          weight: 1,
        },
        score: 88,
        rarity: "SR" as const,
        top3: [],
        reason: "",
        round: 1 as const,
      },
    } as unknown as import("../types").Room;

    const results = await Promise.all([
      getRevealInsight(room),
      getRevealInsight(room),
      getRevealInsight(room),
      getRevealInsight(room),
    ]);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(results.every((r) => r.source === "deepseek")).toBe(true);
    expect(results[0]?.verdict).toBe("全员一致通过。");
  });
});
