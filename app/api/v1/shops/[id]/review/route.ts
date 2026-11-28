import { apiError, apiOk, parseJson } from "@/lib/api";
import { requireUserId, userIdApiError } from "@/lib/api-user";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getShopById } from "@/lib/shops";
import { ugcStore } from "@/lib/ugc-store";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const limited = enforceRateLimit(request, {
    scope: "ugc:review",
    limit: 20,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const { id } = await params;
  if (!getShopById(id)) return apiError("店铺不存在", 404);

  const body = await parseJson<{
    player_id?: string | null;
    rating?: number;
    text?: string;
  }>(request);

  if (body?.rating == null || Number.isNaN(body.rating)) {
    return apiError("请选择评分");
  }

  try {
    const userId = requireUserId(request);
    const review = ugcStore.addReview({
      user_id: userId,
      shop_id: id,
      player_id: body?.player_id ?? null,
      rating: body.rating,
      text: body.text,
    });
    return apiOk({ review });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "点评失败";
    if (msg.includes("用户身份")) return userIdApiError(msg);
    return apiError(msg);
  }
}

export async function GET(request: Request, { params }: Params) {
  const { id } = await params;
  if (!getShopById(id)) return apiError("店铺不存在", 404);

  try {
    const userId = requireUserId(request);
    const ugc = ugcStore.getShopUgc(userId, id);
    return apiOk({
      visit_count: ugc.visit_count,
      reviews: ugc.reviews.slice(0, 8),
      photos: ugc.photos.slice(0, 6).map((p) => ({
        id: p.id,
        created_at: p.created_at,
        data_url: p.data_url,
      })),
    });
  } catch (e) {
    return userIdApiError(e instanceof Error ? e.message : "缺少用户身份");
  }
}
