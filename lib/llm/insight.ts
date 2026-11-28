import { buildReason } from "../arbitrate";
import type { RevealResult, Room } from "../types";
import { chatCompletion } from "./deepseek";
import {
  buildInsightUserPrompt,
  INSIGHT_SYSTEM_PROMPT,
} from "./insight-prompt";
import type { RevealInsight } from "./types";

const globalCache = globalThis as unknown as {
  insightCache?: Map<string, RevealInsight>;
};

function cache(): Map<string, RevealInsight> {
  if (!globalCache.insightCache) globalCache.insightCache = new Map();
  return globalCache.insightCache;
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
  const hit = cache().get(key);
  if (hit) return hit;

  const fallback = buildFallbackInsight(room, reveal);

  try {
    const raw = await chatCompletion(
      [
        { role: "system", content: INSIGHT_SYSTEM_PROMPT },
        { role: "user", content: buildInsightUserPrompt(room, reveal) },
      ],
      { maxTokens: 380, temperature: 0.65 },
    );
    const parsed = parseInsightJson(raw);
    const insight = parsed ?? fallback;
    cache().set(key, insight);
    return insight;
  } catch {
    cache().set(key, fallback);
    return fallback;
  }
}
