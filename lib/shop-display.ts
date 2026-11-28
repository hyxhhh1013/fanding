import type { DistanceTier, PriceBand, Shop, SpicyLevel } from "./types";

export const PRICE_LABEL: Record<PriceBand, string> = {
  low: "≤15 元",
  mid: "15–25 元",
  high: "25+ 元",
};

export const DISTANCE_LABEL: Record<DistanceTier, string> = {
  on_campus: "不出校",
  dongmen: "北门 / 东湖",
  walk_far: "多走会儿",
};

export const SPICY_LABEL: Record<SpicyLevel, string> = {
  0: "不辣",
  1: "微辣",
  2: "重辣",
};

export const TAG_LABEL: Record<string, string> = {
  rice: "米饭",
  noodles: "面",
  fen: "粉",
  hotpot: "火锅",
  snack: "小吃",
  canteen: "食堂",
};

export function shopTags(shop: Shop): string[] {
  return shop.tags.map((t) => TAG_LABEL[t] ?? t);
}

export function shopSummary(shop: Shop): string {
  const parts = [
    DISTANCE_LABEL[shop.distance_tier],
    PRICE_LABEL[shop.price_band],
    `步行约 ${shop.walk_minutes} 分钟`,
  ];
  if (shop.avg_price != null) parts.push(`人均 ¥${shop.avg_price}`);
  if (shop.rating != null) parts.push(`${shop.rating} 分`);
  return parts.join(" · ");
}
