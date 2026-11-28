import { buildReason } from "../arbitrate";
import type { RevealResult, Room } from "../types";
import { chatCompletion } from "./deepseek";
import {
  buildInsightUserPrompt,
  INSIGHT_SYSTEM_PROMPT,
} from "./insight-prompt";
import type { RevealInsight } from "./types";

interface CacheEntry {
  value: RevealInsight;
  expiresAt: number;
}

const MAX_INSIGHT_CACHE = 300;
const SUCCESS_TTL_MS = 2 * 60 * 60 * 1_000;
const FALLBACK_TTL_MS = 30_000;

const globalCache = globalThis as unknown as {
  insightCacheV2?: Map<string, CacheEntry>;
  insightInFlight?: Map<string, Promise<RevealInsight>>;
};

function cache(): Map<string, CacheEntry> {
  if (!globalCache.insightCacheV2) globalCache.insightCacheV2 = new Map();
  return globalCache.insightCacheV2;
}

function inFlight(): Map<string, Promise<RevealInsight>> {
  if (!globalCache.insightInFlight) globalCache.insightInFlight = new Map();
  return globalCache.insightInFlight;
}

function setBoundedCache(key: string, value: RevealInsight, ttlMs: number): void {
  const map = cache();
  const now = Date.now();
  if (map.has(key)) map.delete(key);
  if (map.size >= MAX_INSIGHT_CACHE) {
    for (const [k, entry] of map) {
      if (entry.expiresAt <= now) map.delete(k);
    }
    while (map.size >= MAX_INSIGHT_CACHE) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }
  map.set(key, { value, expiresAt: now + ttlMs });
}

function getCached(key: string): RevealInsight | null {
  const map = cache();
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    map.delete(key);
    return null;
  }
  // Touch LRU order
  map.delete(key);
  map.set(key, entry);
  return entry.value;
}

export function insightCacheKey(room: Room, reveal: RevealResult): string {
  return `${room.code}:${reveal.round}:${reveal.shop.id}`;
}

function clampList(items: unknown, max: number, maxLen: number): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((s) => (s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s));
}

export function parseInsightJson(raw: string): RevealInsight | null {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const verdict = typeof data.verdict === "string" ? data.verdict.trim() : "";
    if (!verdict) return null;
    return {
      verdict: verdict.length > 60 ? `${verdict.slice(0, 59)}…` : verdict,
      tradeoffs: clampList(data.tradeoffs, 3, 30),
      tips: clampList(data.tips, 2, 35),
      source: "deepseek",
    };
  } catch {
    return null;
  }
}

export function buildFallbackInsight(room: Room, reveal: RevealResult): RevealInsight {
  const prefs = room.players
    .map((p) => room.preferences[p.id])
    .filter(Boolean);
  const usedFallback = reveal.round === "fallback";
  const verdict = buildReason(prefs, reveal.round, usedFallback);

  const tradeoffs: string[] = [];
  const budgets = new Set(prefs.map((p) => p.budget));
  if (budgets.size > 1) tradeoffs.push("预算没对齐，饭神在钱包和口味间折中。");
  const distances = new Set(prefs.map((p) => p.distance));
  if (distances.size > 1) tradeoffs.push("有人想躺平不出校，有人愿意多走几步。");
  if (tradeoffs.length === 0) {
    tradeoffs.push("大家偏好不算离谱，这家是综合分最高的。");
  }

  const tips = [
    reveal.shop.walk_minutes >= 12
      ? `步行约 ${reveal.shop.walk_minutes} 分钟，别磨蹭。`
      : "离得不远，现在出发刚好。",
  ];

  return { verdict, tradeoffs, tips, source: "fallback" };
}

export async function getRevealInsight(room: Room): Promise<RevealInsight> {
  const reveal = room.last_reveal;
  if (!reveal) throw new Error("还没有揭晓结果");

  const key = insightCacheKey(room, reveal);
  const hit = getCached(key);
  if (hit) return hit;

  const existing = inFlight().get(key);
  if (existing) return existing;

  const fallback = buildFallbackInsight(room, reveal);

  const task = (async (): Promise<RevealInsight> => {
    try {
      const raw = await chatCompletion(
        [
          { role: "system", content: INSIGHT_SYSTEM_PROMPT },
          { role: "user", content: buildInsightUserPrompt(room, reveal) },
        ],
        { maxTokens: 380, temperature: 0.65 },
      );
      const parsed = parseInsightJson(raw);
      if (parsed) {
        setBoundedCache(key, parsed, SUCCESS_TTL_MS);
        return parsed;
      }
      setBoundedCache(key, fallback, FALLBACK_TTL_MS);
      return fallback;
    } catch {
      // Short TTL on transient LLM failure so later retries can recover
      setBoundedCache(key, fallback, FALLBACK_TTL_MS);
      return fallback;
    } finally {
      inFlight().delete(key);
    }
  })();

  inFlight().set(key, task);
  return task;
}

/** 揭晓瞬间异步预热 AI 洞察，消除翻牌后的转圈等待 */
export function prewarmRevealInsight(room: Room): void {
  if (!room.last_reveal) return;
  void getRevealInsight(room).catch(() => {
    // Fallback already handled inside getRevealInsight
  });
}

export function clearInsightCacheForTest(): void {
  cache().clear();
  inFlight().clear();
}
