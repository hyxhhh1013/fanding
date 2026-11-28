import fs from "fs";
import path from "path";
import type { Shop } from "./types";

let cached: Shop[] | null = null;

function resolveSeedPath(): string {
  const candidates = [
    path.join(process.cwd(), "data", "shops.seed.json"),
    path.join(process.cwd(), "..", "..", "data", "shops.seed.json"),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) return filePath;
  }
  throw new Error("shops.seed.json not found");
}

export function loadShops(): Shop[] {
  if (cached) return cached;
  const raw = fs.readFileSync(resolveSeedPath(), "utf-8");
  cached = JSON.parse(raw) as Shop[];
  return cached;
}

export function getShopById(id: string): Shop | undefined {
  return loadShops().find((s) => s.id === id);
}

export function getPunishmentShop(): Shop {
  const shop = loadShops().find((s) => s.is_punishment_fallback);
  if (!shop) throw new Error("Punishment shop not configured in seed");
  return shop;
}
