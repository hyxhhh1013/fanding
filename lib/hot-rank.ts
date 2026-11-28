/**
 * Hot Top 10 排名算法
 *
 * 综合权重 = weight × rating_bonus × price_bonus × vintage_bonus
 * - weight: 店铺基础权重（口碑/受欢迎度）
 * - rating_bonus: 有评分的加权
 * - price_bonus: 性价比加分（便宜的更容易进 Top 10）
 * - vintage_bonus: 老店加分
 */

import type { Shop } from "./types";

export interface RankedShop {
  shop: Shop;
  hotScore: number;
  rank: number;
}

/** 从 note 中提取老店年份 */
function extractYears(note: string): number {
  const m = note.match(/(\d+)\s*年/);
  return m ? parseInt(m[1], 10) : 0;
}

/** 计算热度分数 */
export function computeHotScore(shop: Shop): number {
  let score = shop.weight * 10;

  // 评分加成: rating 1-5 → 加 0-30 分
  if (shop.rating != null && shop.rating > 0) {
    score += shop.rating * 6;
  }

  // 性价比: 低价 + 高分 = 更热
  if (shop.price_band === "low") score += 12;
  else if (shop.price_band === "mid") score += 6;

  // 老店加成: >5年 +3, >10年 +6, >15年 +10
  const years = extractYears(shop.note ?? "");
  if (years >= 15) score += 10;
  else if (years >= 10) score += 6;
  else if (years >= 5) score += 3;

  // 标签多样性: 小众品类加分
  if (shop.tags.includes("noodles") || shop.tags.includes("fen")) score += 4;
  if (shop.tags.includes("snack")) score += 3;
  if (shop.tags.includes("hotpot")) score += 2;

  // 惩罚餐不进榜
  if (shop.is_punishment_fallback) score = -999;

  return score;
}

/** 生成 Top N */
export function getHotRank(shops: Shop[], n = 10): RankedShop[] {
  const scored = shops
    .map((shop) => ({ shop, hotScore: computeHotScore(shop) }))
    .filter((x) => x.hotScore > 0)
    .sort((a, b) => b.hotScore - a.hotScore)
    .slice(0, n);

  return scored.map((item, i) => ({ ...item, rank: i + 1 }));
}

/** Top 10 徽章 */
export function rankBadge(rank: number): { emoji: string; label: string } {
  if (rank === 1) return { emoji: "🥇", label: "饭神认证" };
  if (rank === 2) return { emoji: "🥈", label: "必吃榜" };
  if (rank === 3) return { emoji: "🥉", label: "口碑王" };
  if (rank <= 5) return { emoji: "🔥", label: "人气爆棚" };
  if (rank <= 8) return { emoji: "⭐", label: "学长推荐" };
  return { emoji: "👍", label: "值得一试" };
}
