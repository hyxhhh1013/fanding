import { apiError, apiOk, parseJson } from "@/lib/api";
import { requireUserId, userIdApiError } from "@/lib/api-user";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getShopById } from "@/lib/shops";
import { ugcStore } from "@/lib/ugc-store";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const limited = enforceRateLimit(request, {
    scope: "ugc:photo",
    limit: 15,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const { id } = await params;
  if (!getShopById(id)) return apiError("店铺不存在", 404);

  const body = await parseJson<{
    player_id?: string | null;
    data_url?: string;
  }>(request);

  if (!body?.data_url?.trim()) return apiError("缺少图片数据");

  try {
    const userId = requireUserId(request);
    const photo = ugcStore.addPhoto({
      user_id: userId,
      shop_id: id,
      player_id: body.player_id ?? null,
      data_url: body.data_url.trim(),
    });
    return apiOk({
      photo: {
        id: photo.id,
        created_at: photo.created_at,
        data_url: photo.data_url,
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "上传失败";
    if (msg.includes("用户身份")) return userIdApiError(msg);
    return apiError(msg);
  }
}
