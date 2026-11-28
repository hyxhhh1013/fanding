import { apiError, apiOk, parseJson } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ player_id?: string; emoji?: string }>(request);

  if (!body?.player_id || !body.emoji) {
    return apiError("缺少 player_id 或 emoji");
  }

  try {
    const room = store.postReaction(code, body.player_id, body.emoji);
    store.prepareRoom(room);
    return apiOk({ room: toPublicRoom(room) });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "发送失败");
  }
}
