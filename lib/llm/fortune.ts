import { buildAlmanac } from "../constants";
import { computeHotShops } from "../hot-shops";
import { chatCompletion } from "./deepseek";
import type { DailyFortune, FortuneMood } from "./fortune-types";

const MOOD_LABEL: Record<FortuneMood, string> = {
  hungry: "饿慌了，赶紧定",
  save: "想省钱",
  campus: "不想出校",
  luck: "听天由命",
};

interface CacheEntry {
  value: DailyFortune;
  expiresAt: number;
}

const MAX_FORTUNE_CACHE = 32;
const SUCCESS_TTL_MS = 24 * 60 * 60 * 1_000;
const FALLBACK_TTL_MS = 30_000;

const globalCache = globalThis as unknown as {
  fortuneCacheV2?: Map<string, CacheEntry>;
  fortuneInFlight?: Map<string, Promise<DailyFortune>>;
};

function cache(): Map<string, CacheEntry> {
  if (!globalCache.fortuneCacheV2) globalCache.fortuneCacheV2 = new Map();
  return globalCache.fortuneCacheV2;
}

function inFlight(): Map<string, Promise<DailyFortune>> {
  if (!globalCache.fortuneInFlight) globalCache.fortuneInFlight = new Map();
  return globalCache.fortuneInFlight;
}

function setBoundedCache(key: string, value: DailyFortune, ttlMs: number): void {
  const map = cache();
  const now = Date.now();
  if (map.has(key)) map.delete(key);
  if (map.size >= MAX_FORTUNE_CACHE) {
    for (const [k, entry] of map) {
      if (entry.expiresAt <= now) map.delete(k);
    }
    while (map.size >= MAX_FORTUNE_CACHE) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }
  map.set(key, { value, expiresAt: now + ttlMs });
}

function getCached(key: string): DailyFortune | null {
  const map = cache();
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

export function fortuneDayKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(
    date,
  );
}

/** 固定按北京时间取小时 (0-23)，避免 UTC 服务器上夜宵/午饭文案错乱 */
export function shanghaiHour(date: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    hour: "numeric",
    hour12: false,
  }).format(date);
  const parsed = Number.parseInt(formatted, 10);
  if (!Number.isFinite(parsed)) return 12;
  return parsed === 24 ? 0 : parsed;
}

export function fortuneCacheKey(day: string, mood: FortuneMood): string {
  return `${day}:${mood}`;
}

export function parseFortuneJson(raw: string): DailyFortune | null {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const yi = typeof data.yi === "string" ? data.yi.trim() : "";
    const ji = typeof data.ji === "string" ? data.ji.trim() : "";
    const recommend =
      typeof data.recommend === "string" ? data.recommend.trim() : "";
    const vibe = typeof data.vibe === "string" ? data.vibe.trim() : "";
    const scoreRaw = typeof data.score === "number" ? data.score : Number(data.score);
    if (!yi || !ji || !recommend) return null;
    const score = Number.isFinite(scoreRaw)
      ? Math.min(99, Math.max(42, Math.round(scoreRaw)))
      : 72;
    return {
      score,
      yi: yi.length > 36 ? `${yi.slice(0, 35)}…` : yi,
      ji: ji.length > 36 ? `${ji.slice(0, 35)}…` : ji,
      recommend: recommend.length > 28 ? `${recommend.slice(0, 27)}…` : recommend,
      vibe: vibe.length > 48 ? `${vibe.slice(0, 47)}…` : vibe || "饭运加载完成。",
      source: "deepseek",
    };
  } catch {
    return null;
  }
}

export function buildFallbackFortune(
  mood: FortuneMood,
  date: Date = new Date(),
): DailyFortune {
  const hour = shanghaiHour(date);
  const isLate = hour >= 20 || hour < 5;
  const almanac = buildAlmanac({
    budget: mood === "save" ? "low" : mood === "hungry" ? "mid" : undefined,
    distance: mood === "campus" ? "on_campus" : undefined,
    spicy: mood === "hungry" ? "2" : undefined,
  });

  const moodBoost: Record<FortuneMood, number> = {
    hungry: 6,
    save: -4,
    campus: 2,
    luck: 8,
  };

  const score = Math.min(
    96,
    Math.max(48, 58 + (hour % 8) * 3 + moodBoost[mood] + (isLate ? -5 : 0)),
  );

  const vibe =
    mood === "hungry"
      ? "单缸柴油机轰鸣，饿得能生吞实验田水稻。"
      : mood === "save"
        ? "经费告急，宜去食堂吃低保。"
        : mood === "campus"
          ? "红楼底蕴庇护，不出校也能吃爽。"
          : "饭神微眯双眼，建议顺其自然。";

  return {
    score,
    yi: almanac.yi,
    ji: almanac.ji,
    recommend: almanac.he,
    vibe,
    source: "fallback",
  };
}

function buildFortunePrompt(mood: FortuneMood): string {
  const hot = computeHotShops(5).map(
    (h) => `${h.shop.name}（${h.shop.distance_tier}）`,
  );
  const now = new Date();
  const hour = shanghaiHour(now);
  const day = fortuneDayKey(now);
  const weekday = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    weekday: "long",
  }).format(now);

  return `湖南农业大学学生「饭定了」首页今日饭运签。
日期：${day} ${weekday}，约 ${hour} 点。
用户此刻心态：${MOOD_LABEL[mood]}。

可参考的热门店（只能从这里推荐，禁止编造其他店名）：
${hot.join("、")}

输出 JSON：
- score: 42-99 的整数，饭运指数
- yi: 宜做什么（吃饭场景），≤18字
- ji: 忌做什么，≤18字
- recommend: 推荐一家店或品类，≤16字，必须来自上面列表或「丰泽/红旗/东门」等校区场景
- vibe: 一句氛围吐槽，≤24字，口语化`;
}

const FORTUNE_SYSTEM = `你是湖南农大学生的赛博神农签筒，风格幽默、硬核农学、极其腹黑。
只输出合法 JSON，不要 markdown。
禁止编造未提供的具体店名；推荐必须来自给定列表或校区泛指（修业广场、红楼、试验田、浏阳河畔、芷兰、丰泽等）。
请在 yi 和 ji 中尽量融入农大校园梗（例如：科研小猪、实验牛、拖拉机、农大酸奶、东湖水等）。`;

export async function getDailyFortune(
  mood: FortuneMood = "luck",
  options?: { refresh?: boolean },
): Promise<DailyFortune> {
  const day = fortuneDayKey();
  const stableKey = fortuneCacheKey(day, mood);

  if (!options?.refresh) {
    const hit = getCached(stableKey);
    if (hit) return hit;

    const existing = inFlight().get(stableKey);
    if (existing) return existing;
  }

  const fallback = buildFallbackFortune(mood);

  const task = (async (): Promise<DailyFortune> => {
    try {
      const raw = await chatCompletion(
        [
          { role: "system", content: FORTUNE_SYSTEM },
          { role: "user", content: buildFortunePrompt(mood) },
        ],
        { maxTokens: 280, temperature: 0.85 },
      );
      const parsed = parseFortuneJson(raw);
      if (parsed) {
        setBoundedCache(stableKey, parsed, SUCCESS_TTL_MS);
        return parsed;
      }
      setBoundedCache(stableKey, fallback, FALLBACK_TTL_MS);
      return fallback;
    } catch (err) {
      const failed: DailyFortune = {
        ...fallback,
        vibe:
          err instanceof Error && err.message.includes("未配置")
            ? "DeepSeek 未配置，请在 .env 中填写 API Key。"
            : fallback.vibe,
      };
      if (!options?.refresh) {
        setBoundedCache(stableKey, failed, FALLBACK_TTL_MS);
      }
      return failed;
    } finally {
      if (!options?.refresh) {
        inFlight().delete(stableKey);
      }
    }
  })();

  if (!options?.refresh) {
    inFlight().set(stableKey, task);
  }
  return task;
}

export function parseFortuneMood(raw: string | null): FortuneMood {
  if (raw === "hungry" || raw === "save" || raw === "campus" || raw === "luck") {
    return raw;
  }
  return "luck";
}

export function clearFortuneCacheForTest(): void {
  cache().clear();
  inFlight().clear();
}
