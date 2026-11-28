export interface RevealInsight {
  verdict: string;
  tradeoffs: string[];
  tips: string[];
  source: "deepseek" | "fallback";
}
