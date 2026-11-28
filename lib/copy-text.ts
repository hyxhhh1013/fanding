import { ROLES } from "./constants";
import type { Player, Preference, RevealResult, Room } from "./types";

function roundLabel(reveal: RevealResult): string {
  if (reveal.round === "fallback") return "惩罚";
  return reveal.round === 1 ? "一" : "二";
}

export function buildCopyText(room: Room): string {
  const reveal = room.last_reveal;
  if (!reveal) return "";

  const n = room.players.length;
  const shop = reveal.shop;
  const playersLine = room.players
    .map((p) => `${p.avatar}${ROLES[p.role].label}`)
    .join(" ");

  const allLow = room.players.every(
    (p) => room.preferences[p.id]?.budget === "low",
  );

  if (allLow && reveal.round !== "fallback") {
    return `匹配度 ${reveal.score}%——主要是因为你们集体选择了「穷」这个 build。\n【${shop.name}】，出发。`;
  }

  if (room.players.length >= 2) {
    return `【饭定了】本局阵容：${playersLine}\n饭神裁定：${shop.name}（${reveal.rarity} · ${reveal.score}%）\n${shop.walk_minutes} 分钟可达 · ${roundLabel(reveal)}轮仲裁\n复制发群，拒绝内耗。`;
  }

  return `经 ${n} 人交卷、饭神 ${roundLabel(reveal)} 轮仲裁：\n今晚官方指定【${shop.name}】\n步行约 ${shop.walk_minutes} 分钟 · 匹配度 ${reveal.score}% · ${reveal.rarity}\n异议保留到明天。`;
}

export function buildShareUrl(code: string, origin: string): string {
  return `${origin}/r/${code}`;
}

export function getPlayer(room: Room, playerId: string): Player | undefined {
  return room.players.find((p) => p.id === playerId);
}

export function getPreferencesList(room: Room): Preference[] {
  return room.players
    .map((p) => room.preferences[p.id])
    .filter(Boolean) as Preference[];
}
