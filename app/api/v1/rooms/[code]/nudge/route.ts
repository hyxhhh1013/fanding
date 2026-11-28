import { apiError, apiOk, parseJson } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";
import type { NudgeTemplate } from "@/lib/types";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{
    player_id?: string;
    to_player_id?: string;
    template?: NudgeTemplate;
  }>(request);

  if (!body?.player_id || !body.to_player_id || !body.template) {
    return apiError("催办信息不完整");
  }

  try {
    const room = store.nudge(code, body.player_id, body.to_player_id, body.template);
    return apiOk({ room: toPublicRoom(room) });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "催办失败");
  }
}
