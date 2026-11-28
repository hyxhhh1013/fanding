import { describe, expect, it } from "vitest";
import { resolveEffectivePlayerId } from "./resolve-player-id";
import type { PublicRoom } from "./types";

function room(partial: Partial<PublicRoom> & Pick<PublicRoom, "code">): PublicRoom {
  return {
    max_players: 4,
    status: "WAITING",
    round: 1,
    host_player_id: "host-1",
    player_count: 1,
    submitted_count: 0,
    fortune_percent: 0,
    players: [
      {
        id: "host-1",
        nickname: "队长",
        avatar: "🍜",
        role: "captain",
        is_host: true,
        veto_used: false,
        confirmed: false,
        preference_submitted: false,
      },
    ],
    last_reveal: null,
    final_shop_id: null,
    reveal_tap_started_at: null,
    reveal_tap_count: 0,
    reveal_tap_player_ids: [],
    reveal_tap_seconds_left: 5,
    reveal_can_fire: false,
    reveal_perfect: false,
    nudges: [],
    lobby_barrages: [],
    reaction_started_at: null,
    reactions: [],
    reaction_seconds_left: 0,
    ...partial,
    code: partial.code,
  };
}

describe("resolveEffectivePlayerId", () => {
  it("returns null when newcomer scans QR into waiting multi room", () => {
    const r = room({ code: "ABCD" });
    expect(resolveEffectivePlayerId(r, null)).toBeNull();
  });

  it("returns stored player when they belong to the room", () => {
    const r = room({
      code: "ABCD",
      players: [
        {
          id: "host-1",
          nickname: "队长",
          avatar: "🍜",
          role: "captain",
          is_host: true,
          veto_used: false,
          confirmed: false,
          preference_submitted: false,
        },
        {
          id: "guest-2",
          nickname: "胖虎",
          avatar: "🍖",
          role: "peacemaker",
          is_host: false,
          veto_used: false,
          confirmed: false,
          preference_submitted: false,
        },
      ],
      player_count: 2,
    });
    expect(resolveEffectivePlayerId(r, "guest-2")).toBe("guest-2");
  });

  it("returns null for stale player id from another room", () => {
    const r = room({ code: "ABCD" });
    expect(resolveEffectivePlayerId(r, "old-player-id")).toBeNull();
  });

  it("falls back to host for solo trial without pid", () => {
    const r = room({
      code: "SOLO",
      max_players: 1,
      host_player_id: "solo-1",
      players: [
        {
          id: "solo-1",
          nickname: "试玩",
          avatar: "🍜",
          role: "captain",
          is_host: true,
          veto_used: false,
          confirmed: false,
          preference_submitted: false,
        },
      ],
    });
    expect(resolveEffectivePlayerId(r, null)).toBe("solo-1");
  });
});
