import { apiError, apiOk, parseJson } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";
import { evaluateRevealTap } from "@/lib/reveal-tap";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ player_id?: string }>(request);
  if (!body?.player_id) return apiError("缺少 player_id");

  try {
    const room = store.revealTap(code, body.player_id);
    store.prepareRoom(room);
    const tapCount = Object.keys(room.reveal_taps).length;
    const evalResult = evaluateRevealTap({
      tapCount,
      playerCount: room.players.length,
      startedAt: room.reveal_tap_started_at,
    });
    return apiOk({
      room: toPublicRoom(room),
      ready: evalResult.canReveal,
      perfect: evalResult.perfect,
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "同步开饭失败");
  }
}
