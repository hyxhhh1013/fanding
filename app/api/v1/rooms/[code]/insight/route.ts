import { apiError, apiOk } from "@/lib/api";
import { getRevealInsight } from "@/lib/llm/insight";
import { store } from "@/lib/store";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const room = store.getRoomByCode(code);
  if (!room) return apiError("房间不存在", 404);
  if (!room.last_reveal) return apiError("还没有揭晓结果", 400);

  const insight = await getRevealInsight(room);
  return apiOk({ insight });
}
