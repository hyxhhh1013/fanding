import { apiError, apiOk, parseJson } from "@/lib/api";
import { ROLES } from "@/lib/constants";
import { enforceRateLimit } from "@/lib/rate-limit";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, {
    scope: "rooms:create",
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const body = await parseJson<{
    max_players?: number;
    nickname?: string;
    avatar?: string;
  }>(request);

  if (
    body?.max_players == null ||
    ![1, 2, 3, 4].includes(body.max_players) ||
    !body.avatar ||
    !body.nickname?.trim()
  ) {
    return apiError("缺少 max_players、nickname 或 avatar");
  }

  try {
    const room = store.createRoom({
      max_players: body.max_players,
      nickname: body.nickname,
      avatar: body.avatar,
    });
    store.prepareRoom(room);
    const host = room.players[0];
    return apiOk({
      room_id: room.id,
      code: room.code,
      host_player_id: host.id,
      role: host.role,
      role_label: ROLES[host.role].label,
      room: toPublicRoom(room),
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "创建失败");
  }
}
