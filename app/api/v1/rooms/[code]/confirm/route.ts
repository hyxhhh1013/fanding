import { apiError, apiOk, parseJson } from "@/lib/api";
import { requireUserId, userIdApiError } from "@/lib/api-user";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";
import { ugcStore } from "@/lib/ugc-store";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{ player_id?: string }>(request);
  if (!body?.player_id) return apiError("缺少 player_id");

  try {
    const userId = requireUserId(request);
    const room = store.confirm(code, body.player_id);
    store.prepareRoom(room);
    const shopId = room.final_shop_id ?? room.last_reveal?.shop.id;
    if (shopId) ugcStore.recordVisit(userId, shopId);
    return apiOk({ room: toPublicRoom(room) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "确认失败";
    if (msg.includes("用户身份")) return userIdApiError(msg);
    return apiError(msg);
  }
}
