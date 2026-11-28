import { apiError, apiOk } from "@/lib/api";
import { buildCopyText } from "@/lib/copy-text";
import { store } from "@/lib/store";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const room = store.getRoomByCode(code);
  if (!room) return apiError("房间不存在", 404);
  if (!room.last_reveal) return apiError("还没有结果");

  return apiOk({ text: buildCopyText(room) });
}
