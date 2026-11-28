import { apiOk } from "@/lib/api";
import { loadShops } from "@/lib/shops";

export async function GET() {
  const shops = loadShops().filter((s) => !s.is_punishment_fallback);
  return apiOk({ count: shops.length, shops });
}
