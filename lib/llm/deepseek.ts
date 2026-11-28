import fs from "fs";
import path from "path";

export type ChatMessage = { role: "system" | "user"; content: string };

function readEnvKey(): string | undefined {
  // 1. 运行时环境变量
  if (process.env.DEEPSEEK_API_KEY?.trim()) return process.env.DEEPSEEK_API_KEY.trim();
  // 2. .env 文件兜底（standalone 模式编译后 process.env 可能为空）
  try {
    const envPath = path.join(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      const match = content.match(/^DEEPSEEK_API_KEY=(.+)$/m);
      if (match?.[1]) return match[1].trim();
    }
  } catch { /* ignore */ }
  return undefined;
}

export function deepSeekConfig() {
  const apiKey = readEnvKey();
  const baseUrl = (process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com").replace(
    /\/$/,
    "",
  );
  const model = process.env.DEEPSEEK_MODEL ?? "deepseek-chat";
  const enabled = process.env.LLM_ENABLED !== "false" && Boolean(apiKey);
  return { apiKey, baseUrl, model, enabled };
}

export function getLlmStatus() {
  const { enabled, model, baseUrl } = deepSeekConfig();
  return {
    enabled,
    model,
    baseUrl,
    configured: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
  };
}

export async function chatCompletion(
  messages: ChatMessage[],
  options?: { maxTokens?: number; temperature?: number },
): Promise<string> {
  const { apiKey, baseUrl, model, enabled } = deepSeekConfig();
  if (!enabled || !apiKey) {
    throw new Error("DeepSeek 未配置");
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options?.temperature ?? 0.6,
      max_tokens: options?.maxTokens ?? 400,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`DeepSeek ${res.status}${text ? `: ${text.slice(0, 120)}` : ""}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("DeepSeek 返回为空");
  return content;
}
