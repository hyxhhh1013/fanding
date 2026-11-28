import {
  BLACKLIST_OPTIONS,
  BUDGET_OPTIONS,
  DISTANCE_OPTIONS,
  ROLES,
  SECRET_WISH_OPTIONS,
  SPICY_OPTIONS,
} from "../constants";
import { SPICY_LABEL, shopSummary } from "../shop-display";
import type { Player, Preference, RevealResult, Room, Shop } from "../types";

function labelPref<T extends string>(
  value: T,
  options: readonly { value: T; label: string; desc?: string }[],
): string {
  const hit = options.find((o) => o.value === value);
  return hit ? `${hit.label}${hit.desc ? `（${hit.desc}）` : ""}` : value;
}

function playerLine(player: Player, pref: Preference | undefined): string {
  const role = ROLES[player.role].label;
  if (!pref) return `${player.nickname}（${role}）：未交卷`;
  const blacklist = pref.blacklist
    .map((b) => BLACKLIST_OPTIONS.find((o) => o.value === b)?.label ?? b)
    .join("、");
  const wish = pref.secret_wish
    ? SECRET_WISH_OPTIONS.find((o) => o.value === pref.secret_wish)?.label
    : null;
  return [
    `${player.nickname}（${role}）`,
    `预算${labelPref(pref.budget, BUDGET_OPTIONS)}`,
    `辣度${labelPref(pref.spicy, SPICY_OPTIONS)}`,
    `距离${labelPref(pref.distance, DISTANCE_OPTIONS)}`,
    blacklist ? `忌口：${blacklist}` : null,
    wish ? `心愿：${wish}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

function shopLine(shop: Shop, mark?: string): string {
  const tags = shop.tags.join("/");
  return [
    mark ? `${mark} ${shop.name}` : shop.name,
    shopSummary(shop),
    `辣度${SPICY_LABEL[shop.spicy_level]}`,
    tags ? `标签：${tags}` : null,
    shop.note ? `备注：${shop.note}` : null,
    shop.rating != null ? `评分${shop.rating}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function buildInsightUserPrompt(room: Room, reveal: RevealResult): string {
  const players = room.players
    .map((p) => playerLine(p, room.preferences[p.id]))
    .join("\n");

  const winner = reveal.shop;
  const others = reveal.top3.filter((s) => s.id !== winner.id);

  const top3Block = [
    `【选中】${shopLine(winner)}`,
    ...others.map((s, i) => `【候选${i + 1}】${shopLine(s)}`),
  ].join("\n");

  const roundText =
    reveal.round === "fallback"
      ? "惩罚餐"
      : reveal.round === 2
        ? "第二轮（有人否决后重抽）"
        : "第一轮";

  return `湖南农业大学室友饭局，${room.players.length} 人，${roundText}。
匹配度 ${reveal.score}%，稀有度 ${reveal.rarity}。
规则引擎已选定【${winner.name}】，你不要改选其他店，只负责解释和建议。

## 成员偏好
${players}

## 候选对比（仅以下店铺，禁止编造）
${top3Block}

## 输出要求
返回 JSON，字段：
- verdict: 一句饭神判词，口语化，≤40字
- tradeoffs: 2条妥协点，每条≤25字
- tips: 1条出发建议（排队/人均/步行），≤30字`;
}

export const INSIGHT_SYSTEM_PROMPT = `你是「饭定了」的饭神解说员，面向湖南农大学生。
语气：幽默、接地气、不装专家；禁止说教和长篇大论。
只能引用用户给出的店名与事实，不能编造未出现的店铺或价格。
必须输出合法 JSON，不要 markdown 代码块。`;
