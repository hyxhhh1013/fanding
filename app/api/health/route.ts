import { apiOk } from "@/lib/api";
import { getPublicAppUrl } from "@/lib/app-url";
import { getLlmStatus } from "@/lib/llm/deepseek";
import { store } from "@/lib/store";

const startedAt = Date.now();

export async function GET() {
  const purged = store.purgeExpired();
  const stats = store.getStats();

  return apiOk({
    ok: true,
    site: getPublicAppUrl(),
    uptime_sec: Math.floor((Date.now() - startedAt) / 1000),
    rooms: stats.rooms,
    players: stats.players,
    purged,
    version: process.env.npm_package_version ?? "0.1.0",
    llm: getLlmStatus(),
  });
}
