import { loadShops } from "./shops";
import type { Shop } from "./types";
import { ugcStore } from "./ugc-store";

export interface HotShopEntry {
  rank: number;
  shop: Shop;
  score: number;
  visit_count: number;
  review_count: number;
  photo_count: number;
  /** 综合评分（用户点评 + 平台爬取，或种子权重兜底） */
  avg_rating: number;
  scraped_rating: number | null;
  user_review_count: number;
  visited_by_me: boolean;
}

function combineRating(
  shop: Shop,
  userAvg: number | null,
): { combined: number; scraped: number | null } {
  const scraped = shop.rating ?? null;

  if (userAvg != null && scraped != null) {
    return {
      combined: Math.round((userAvg * 0.55 + scraped * 0.45) * 10) / 10,
      scraped,
    };
  }
  if (userAvg != null) {
    return { combined: userAvg, scraped };
  }
  if (scraped != null) {
    return { combined: scraped, scraped };
  }
  return {
    combined: Math.round((3.2 + shop.weight * 0.35) * 10) / 10,
    scraped: null,
  };
}

/** 全站 Hot 总榜：种子/爬取数据 + 全用户 UGC 综合评分 */
export function computeHotShops(
  limit = 10,
  viewerUserId?: string | null,
): HotShopEntry[] {
  const global = ugcStore.aggregateGlobalByShop();
  const userShops = viewerUserId
    ? ugcStore.getUserActiveShopIds(viewerUserId)
    : new Set<string>();

  const ranked = loadShops()
    .filter((s) => !s.is_punishment_fallback)
    .map((shop) => {
      const ugc = global.get(shop.id) ?? {
        visit_count: 0,
        review_count: 0,
        photo_count: 0,
        avg_user_rating: null,
      };

      const { combined, scraped } = combineRating(
        shop,
        ugc.avg_user_rating,
      );

      const score =
        shop.weight * 18 +
        combined * 10 +
        ugc.visit_count * 4 +
        ugc.review_count * 2.5 +
        ugc.photo_count * 1.5;

      return {
        shop,
        score,
        visit_count: ugc.visit_count,
        review_count: ugc.review_count,
        photo_count: ugc.photo_count,
        avg_rating: combined,
        scraped_rating: scraped,
        user_review_count: ugc.review_count,
        visited_by_me: viewerUserId ? userShops.has(shop.id) : false,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return ranked.map((entry, idx) => ({
    rank: idx + 1,
    ...entry,
  }));
}
