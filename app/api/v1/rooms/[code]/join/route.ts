import { apiError, apiOk, parseJson } from "@/lib/api";
import { ROLES } from "@/lib/constants";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ nickname?: string; avatar?: string }>(request);
  if (!body?.nickname || !body.avatar) {
    return apiError("缺少 nickname 或 avatar");
  }

  try {
    const { room, player } = store.joinRoom(code, {
      nickname: body.nickname,
      avatar: body.avatar,
    });
    store.prepareRoom(room);
    return apiOk({
      player_id: player.id,
      role: player.role,
      role_label: ROLES[player.role].label,
      room: toPublicRoom(room),
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "加入失败");
  }
}
