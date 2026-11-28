import { apiError, apiOk } from "@/lib/api";
import { store } from "@/lib/store";
import { toPublicRoom } from "@/lib/serialize";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const room = store.getRoomByCode(code);
  if (!room) return apiError("房间不存在", 404);
  store.prepareRoom(room);
  return apiOk({ room: toPublicRoom(room) });
}
