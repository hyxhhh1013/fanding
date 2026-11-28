import type { Shop } from "./types";

const MASCOTS = ["🐷", "🐮", "🦞", "🐸", "🐔", "🥟"] as const;

export function shopMascot(shop: Shop, index = 0): string {
  if (shop.is_punishment_fallback) return "😶";
  if (shop.tags.includes("hotpot") || shop.tags.includes("fen")) return "🦞";
  if (shop.tags.includes("snack")) return "🐷";
  if (shop.tags.includes("noodles")) return "🥟";
  if (shop.tags.includes("rice")) return "🐮";
  return MASCOTS[index % MASCOTS.length];
}

export function shopShortName(name: string): string {
  if (name.length <= 10) return name;
  return `${name.slice(0, 9)}…`;
}
