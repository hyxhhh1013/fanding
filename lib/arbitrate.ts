import type {
  BudgetPref,
  DistancePref,
  Preference,
  Rarity,
  Shop,
  SpicyPref,
} from "./types";
import { getPunishmentShop, loadShops } from "./shops";

const DIST_RANK: Record<string, number> = {
  on_campus: 0,
  dongmen: 1,
  walk_far: 2,
};

const BUDGET_ORDER: BudgetPref[] = ["low", "mid", "high"];

function budgetAdjacent(a: BudgetPref, b: BudgetPref): boolean {
  return Math.abs(BUDGET_ORDER.indexOf(a) - BUDGET_ORDER.indexOf(b)) === 1;
}

export function aggregateBudget(prefs: Preference[]): BudgetPref {
  const sets = prefs.map((p) => new Set<BudgetPref>([p.budget]));
  let intersection = new Set(BUDGET_ORDER);
  for (const s of sets) {
    intersection = new Set([...intersection].filter((x) => s.has(x)));
  }
  if (intersection.size > 0) {
    return [...intersection].sort(
      (a, b) => BUDGET_ORDER.indexOf(a) - BUDGET_ORDER.indexOf(b),
    )[0];
  }
  const midIdx = Math.floor(
    prefs.reduce((sum, p) => sum + BUDGET_ORDER.indexOf(p.budget), 0) /
      prefs.length,
  );
  return BUDGET_ORDER[midIdx] ?? "mid";
}

export function aggregateSpicy(prefs: Preference[]): number {
  return Math.max(...prefs.map((p) => Number(p.spicy)));
}

export function aggregateDistance(prefs: Preference[]): DistancePref {
  return prefs.reduce((strictest, p) => {
    return DIST_RANK[p.distance] < DIST_RANK[strictest] ? p.distance : strictest;
  }, prefs[0]?.distance ?? "walk_far");
}

export function aggregateBlacklist(prefs: Preference[]): string[] {
  const tags = new Set<string>();
  for (const p of prefs) {
    for (const t of p.blacklist) tags.add(t);
  }
  return [...tags];
}

function shopAllowedByDistance(shop: Shop, strict: DistancePref): boolean {
  return DIST_RANK[shop.distance_tier] <= DIST_RANK[strict];
}

function budgetScore(shop: Shop, grupo: BudgetPref): number {
  if (shop.price_band === grupo) return 3;
  if (budgetAdjacent(shop.price_band, grupo)) return 1;
  return 0;
}

function spicyScore(shop: Shop, grupoSpicy: number): number {
  return shop.spicy_level >= grupoSpicy ? 2 : 0;
}

function applySecretBoost(shop: Shop, prefs: Preference[]): number {
  let w = shop.weight;
  for (const p of prefs) {
    if (!p.secret_wish || p.secret_wish === "luck") continue;
    if (p.secret_wish === "hot" && (shop.tags.includes("hotpot") || shop.spicy_level >= 2)) {
      w *= 1.5;
    }
    if (p.secret_wish === "save" && shop.price_band === "low") w *= 1.5;
    if (p.secret_wish === "walk" && shop.distance_tier === "walk_far") w *= 1.3;
  }
  return w;
}

function scoreShop(
  shop: Shop,
  prefs: Preference[],
  grupoBudget: BudgetPref,
  grupoSpicy: number,
): number {
  const base = budgetScore(shop, grupoBudget) + spicyScore(shop, grupoSpicy) + 1;
  return base * applySecretBoost(shop, prefs);
}

export function scoreToDisplay(score: number, maxScore: number): number {
  if (maxScore <= 0) return 60;
  const normalized = score / maxScore;
  return Math.min(98, Math.max(60, Math.round(60 + normalized * 38)));
}

export function scoreToRarity(displayScore: number): Rarity {
  if (displayScore >= 88) return "SR";
  if (displayScore >= 75) return "R";
  return "N";
}

export function buildReason(
  prefs: Preference[],
  round: 1 | 2 | "fallback",
  usedFallback: boolean,
): string {
  const solo = prefs.length === 1;
  if (usedFallback) {
    return solo
      ? "条件太严苛了，饭神只能祭出兜底餐了。"
      : "既然你们这么挑，饭神只能上惩罚餐了。";
  }
  if (round === 2) return "饭神已阅读否决意见，换了一家。";
  const budgets = new Set(prefs.map((p) => p.budget));
  if (budgets.size === 1) {
    return solo ? "精准命中你的预算和口味偏好。" : "你们钱包达成罕见共识。";
  }
  return "距离、预算、黑名单综合研判。";
}

export interface ArbitrateOptions {
  excludeShopIds?: string[];
  forcePunishment?: boolean;
}

export interface ArbitrateOutput {
  winner: Shop;
  top3: Shop[];
  rawScore: number;
  displayScore: number;
  rarity: Rarity;
  reason: string;
  round: 1 | 2 | "fallback";
}

export function arbitrate(
  prefs: Preference[],
  round: 1 | 2 = 1,
  options: ArbitrateOptions = {},
): ArbitrateOutput {
  if (options.forcePunishment) {
    const shop = getPunishmentShop();
    return {
      winner: shop,
      top3: [shop],
      rawScore: 1,
      displayScore: 66,
      rarity: "N",
      reason: buildReason(prefs, "fallback", true),
      round: "fallback",
    };
  }

  const shops = loadShops().filter(
    (s) =>
      !s.is_punishment_fallback &&
      !(options.excludeShopIds ?? []).includes(s.id),
  );

  const blacklist = aggregateBlacklist(prefs);
  const grupoBudget = aggregateBudget(prefs);
  const grupoSpicy = aggregateSpicy(prefs);
  const grupoDistance = aggregateDistance(prefs);

  let candidates = shops.filter(
    (s) =>
      shopAllowedByDistance(s, grupoDistance) &&
      !s.tags.some((t) => blacklist.includes(t)),
  );

  if (candidates.length === 0) {
    candidates = shops.filter((s) => shopAllowedByDistance(s, grupoDistance));
  }
  if (candidates.length === 0) {
    candidates = shops.filter((s) => !s.is_punishment_fallback);
  }
  if (candidates.length === 0) {
    return arbitrate(prefs, round, { ...options, forcePunishment: true });
  }

  const scored = candidates
    .map((shop) => ({
      shop,
      score: scoreShop(shop, prefs, grupoBudget, grupoSpicy),
    }))
    .sort((a, b) => b.score - a.score);

  const top3 = scored.slice(0, 3).map((x) => x.shop);
  const pool = scored.slice(0, 3);
  const totalWeight = pool.reduce((sum, x) => sum + x.score, 0);
  let pick = Math.random() * totalWeight;
  let winnerEntry = pool[0];
  for (const entry of pool) {
    pick -= entry.score;
    if (pick <= 0) {
      winnerEntry = entry;
      break;
    }
  }

  const maxScore = scored[0]?.score ?? 1;
  const displayScore = scoreToDisplay(winnerEntry.score, maxScore);
  const rarity = scoreToRarity(displayScore);

  return {
    winner: winnerEntry.shop,
    top3,
    rawScore: winnerEntry.score,
    displayScore,
    rarity,
    reason: buildReason(prefs, round, false),
    round,
  };
}

export function arbitratePunishment(): ArbitrateOutput {
  const shop = getPunishmentShop();
  return {
    winner: shop,
    top3: [shop],
    rawScore: 1,
    displayScore: 66,
    rarity: "N",
    reason: `既然你们这么挑，饭神决定惩罚你们去 ${shop.name}。`,
    round: "fallback",
  };
}
