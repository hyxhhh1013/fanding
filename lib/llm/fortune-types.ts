export type FortuneMood = "hungry" | "save" | "campus" | "luck";

export interface DailyFortune {
  score: number;
  yi: string;
  ji: string;
  recommend: string;
  vibe: string;
  source: "deepseek" | "fallback";
}
