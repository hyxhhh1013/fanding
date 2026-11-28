import { apiError, apiOk, parseJson } from "@/lib/api";
import { prewarmRevealInsight } from "@/lib/llm/insight";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ player_id?: string }>(request);
  if (!body?.player_id) return apiError("缺少 player_id");

  try {
    const room = store.reveal(code, body.player_id);
    prewarmRevealInsight(room);
    return apiOk({
      room: toPublicRoom(room),
      reveal: room.last_reveal,
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "揭晓失败");
  }
}
