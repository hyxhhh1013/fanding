import { apiError, apiOk, parseJson } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";
import type { BlacklistTag, BudgetPref, DistancePref, SecretWish, SpicyPref } from "@/lib/types";

type Params = { params: Promise<{ code: string }> };

export async function POST(request: Request, { params }: Params) {
  const { code } = await params;
  const body = await parseJson<{
    player_id?: string;
    budget?: BudgetPref;
    spicy?: SpicyPref;
    distance?: DistancePref;
    blacklist?: BlacklistTag[];
    secret_wish?: SecretWish;
  }>(request);

  if (!body?.player_id || !body.budget || !body.spicy || !body.distance) {
    return apiError("偏好信息不完整");
  }

  try {
    const room = store.submitPreferences(code, body.player_id, {
      budget: body.budget,
      spicy: body.spicy,
      distance: body.distance,
      blacklist: body.blacklist ?? [],
      secret_wish: body.secret_wish ?? null,
    });
    return apiOk({ room: toPublicRoom(room) });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : "交卷失败");
  }
}
