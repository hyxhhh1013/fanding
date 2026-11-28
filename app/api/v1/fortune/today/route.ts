import { apiOk } from "@/lib/api";
import { getDailyFortune, parseFortuneMood } from "@/lib/llm/fortune";
import { getLlmStatus } from "@/lib/llm/deepseek";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mood = parseFortuneMood(searchParams.get("mood"));
  const refresh = searchParams.get("refresh") === "1";

  if (refresh) {
    const limited = enforceRateLimit(request, {
      scope: "llm:fortune:refresh",
      limit: 10,
      windowMs: 60_000,
    });
    if (limited) return limited;
  }

  const fortune = await getDailyFortune(mood, { refresh });
  return apiOk({ fortune, mood, llm: getLlmStatus() });
}
