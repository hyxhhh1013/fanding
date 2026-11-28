import { describe, expect, it } from "vitest";
import {
  buildFallbackFortune,
  fortuneCacheKey,
  fortuneDayKey,
  parseFortuneJson,
  parseFortuneMood,
  shanghaiHour,
} from "./fortune";

describe("parseFortuneMood", () => {
  it("accepts known moods", () => {
    expect(parseFortuneMood("hungry")).toBe("hungry");
    expect(parseFortuneMood("invalid")).toBe("luck");
  });
});

describe("parseFortuneJson", () => {
  it("parses llm payload", () => {
    const out = parseFortuneJson(
      JSON.stringify({
        score: 88,
        yi: "组团下馆子",
        ji: "空腹刷手机",
        recommend: "农大酸奶",
        vibe: "饿就对了",
      }),
    );
    expect(out?.source).toBe("deepseek");
    expect(out?.score).toBe(88);
  });
});

describe("buildFallbackFortune", () => {
  it("returns stable fields", () => {
    const f = buildFallbackFortune("save");
    expect(f.source).toBe("fallback");
    expect(f.yi.length).toBeGreaterThan(0);
    expect(f.score).toBeGreaterThanOrEqual(42);
    expect(f.score).toBeLessThanOrEqual(99);
  });
});

describe("fortuneCacheKey", () => {
  it("keys by day and mood", () => {
    const day = fortuneDayKey();
    expect(fortuneCacheKey(day, "luck")).toBe(`${day}:luck`);
  });
});

describe("shanghaiHour", () => {
  it("computes Asia/Shanghai hour regardless of host timezone", () => {
    // 2026-06-14T16:30:00Z === 2026-06-15 00:30 Asia/Shanghai
    expect(shanghaiHour(new Date("2026-06-14T16:30:00Z"))).toBe(0);
    // 2026-06-14T04:15:00Z === 2026-06-14 12:15 Asia/Shanghai
    expect(shanghaiHour(new Date("2026-06-14T04:15:00Z"))).toBe(12);
    // 2026-06-14T14:00:00Z === 2026-06-14 22:00 Asia/Shanghai
    expect(shanghaiHour(new Date("2026-06-14T14:00:00Z"))).toBe(22);
  });
});
