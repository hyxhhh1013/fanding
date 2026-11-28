import { describe, expect, it } from "vitest";
import { toPublicRoom } from "./serialize";
import type { Room } from "./types";

function minimalRoom(overrides: Partial<Room> = {}): Room {
  const hostId = "host-1";
  return {
    id: "room-1",
    code: "ABCD",
    max_players: 1,
    host_player_id: hostId,
    status: "PREFERENCES",
    round: 1,
    r1_shop_id: null,
    r2_shop_id: null,
    final_shop_id: null,
    last_reveal: null,
    reveal_tap_started_at: null,
    reveal_taps: {},
    reveal_perfect: false,
    nudges: [],
    lobby_barrages: [],
    reaction_started_at: null,
    reactions: [],
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 3600_000).toISOString(),
    players: [
      {
        id: hostId,
        room_id: "room-1",
        nickname: "试玩",
        avatar: "🍜",
        role: "captain",
        is_host: true,
        veto_used: false,
        confirmed: false,
        joined_at: new Date().toISOString(),
      },
    ],
    preferences: {},
    ...overrides,
  };
}

describe("toPublicRoom", () => {
  it("tolerates missing lobby_barrages on legacy rooms", () => {
    const room = minimalRoom();
    delete (room as { lobby_barrages?: Room["lobby_barrages"] }).lobby_barrages;

    const pub = toPublicRoom(room);
    expect(pub.lobby_barrages).toEqual([]);
    expect(pub.max_players).toBe(1);
  });
});
