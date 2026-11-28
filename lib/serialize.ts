import type { PublicRoom, RevealResult, Room } from "./types";
import { evaluateRevealTap } from "./reveal-tap";
import { reactionSecondsLeft } from "./reactions";

export function toPublicRoom(room: Room): PublicRoom {
  const submitted = Object.keys(room.preferences).length;
  const fortune_percent =
    room.players.length === 0
      ? 0
      : Math.round((submitted / room.players.length) * 100);

  const tapCount = Object.keys(room.reveal_taps).length;
  const tapEval = evaluateRevealTap({
    tapCount,
    playerCount: room.players.length,
    startedAt: room.reveal_tap_started_at,
  });
  const reveal_can_fire =
    room.max_players === 1 && room.status === "REVEAL_READY"
      ? true
      : tapEval.canReveal;

  return {
    code: room.code,
    max_players: room.max_players,
    status: room.status,
    round: room.round,
    host_player_id: room.host_player_id,
    player_count: room.players.length,
    submitted_count: submitted,
    fortune_percent,
    players: room.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      role: p.role,
      is_host: p.is_host,
      veto_used: p.veto_used,
      confirmed: p.confirmed,
      preference_submitted: Boolean(room.preferences[p.id]),
    })),
    last_reveal: room.last_reveal,
    final_shop_id: room.final_shop_id,
    reveal_tap_started_at: room.reveal_tap_started_at,
    reveal_tap_count: Object.keys(room.reveal_taps).length,
    reveal_tap_player_ids: Object.keys(room.reveal_taps),
    reveal_tap_seconds_left: tapEval.secondsLeft,
    reveal_can_fire,
    reveal_perfect: room.reveal_perfect,
    nudges: (room.nudges ?? []).slice(-10),
    lobby_barrages: (room.lobby_barrages ?? []).slice(-20),
    reaction_started_at: room.reaction_started_at,
    reactions: room.reactions,
    reaction_seconds_left: reactionSecondsLeft(room.reaction_started_at),
  };
}

export function revealToResult(
  output: ReturnType<typeof import("./arbitrate").arbitrate>,
): RevealResult {
  return {
    shop: output.winner,
    score: output.displayScore,
    rarity: output.rarity,
    top3: output.top3,
    reason: output.reason,
    round: output.round,
  };
}
