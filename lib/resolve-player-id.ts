import type { PublicRoom } from "./types";

/** 解析当前浏览器在该房间中的玩家身份（须已在房间内，或单人房试玩） */
export function resolveEffectivePlayerId(
  room: PublicRoom | null,
  playerId: string | null,
): string | null {
  if (!room) return playerId;
  if (playerId && room.players.some((p) => p.id === playerId)) return playerId;
  if (room.max_players === 1 && room.host_player_id) return room.host_player_id;
  return null;
}
