import { apiError, apiOk, parseJson } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ player_id?: string }>(request);
  if (!body?.player_id) return apiError("缺少 player_id");

  try {
    const room = store.startEarly(code, body.player_id);
    return apiOk({ room: toPublicRoom(room) });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "无法开始");
  }
}
