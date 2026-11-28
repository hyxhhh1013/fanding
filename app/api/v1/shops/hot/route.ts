import { NextResponse } from "next/server";
import { loadShops } from "@/lib/shops";
import { getHotRank } from "@/lib/hot-rank";

export async function GET() {
  const shops = loadShops().filter((s) => !s.is_punishment_fallback);
  const ranked = getHotRank(shops, 10);

  const hot = ranked.map((item) => ({
    rank: item.rank,
    shop_id: item.shop.id,
    name: item.shop.name,
    score: Math.round(item.hotScore),
    visit_count: 0,
    photo_count: 0,
    avg_rating: item.shop.rating ?? 0,
    scraped_rating: item.shop.rating ?? null,
    user_review_count: 0,
    visited_by_me: false,
    walk_minutes: item.shop.walk_minutes,
  }));

  return NextResponse.json({ hot });
}
