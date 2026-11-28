import { apiOk } from "@/lib/api";
import { getDailyFortune, parseFortuneMood } from "@/lib/llm/fortune";
import { getLlmStatus } from "@/lib/llm/deepseek";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mood = parseFortuneMood(searchParams.get("mood"));
  const refresh = searchParams.get("refresh") === "1";
  const fortune = await getDailyFortune(mood, { refresh });
  return apiOk({ fortune, mood, llm: getLlmStatus() });
}
