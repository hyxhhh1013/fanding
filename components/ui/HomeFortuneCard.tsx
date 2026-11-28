"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchDailyFortune } from "@/lib/client";
import type { DailyFortune, FortuneMood } from "@/lib/llm/fortune-types";

const MOODS: { id: FortuneMood; label: string; emoji: string }[] = [
  { id: "hungry", label: "饿慌了", emoji: "🔥" },
  { id: "save", label: "想省钱", emoji: "💰" },
  { id: "campus", label: "不出校", emoji: "🏫" },
  { id: "luck", label: "听天由命", emoji: "🎲" },
];

const MOOD_STORAGE = "fanding_fortune_mood";

export function HomeFortuneCard() {
  const [mood, setMood] = useState<FortuneMood>("luck");
  const [fortune, setFortune] = useState<DailyFortune | null>(null);
  const [llmOk, setLlmOk] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(MOOD_STORAGE) as FortuneMood | null;
    if (saved && MOODS.some((m) => m.id === saved)) setMood(saved);
  }, []);

  const load = useCallback(async (nextMood: FortuneMood, withShake = false) => {
    if (withShake) {
      setShake(true);
      window.setTimeout(() => setShake(false), 520);
    }
    setLoading(true);
    try {
      const data = await fetchDailyFortune(nextMood, { refresh: withShake });
      setFortune(data.fortune);
      setLlmOk(data.llm?.enabled ?? null);
    } catch {
      setFortune(null);
      setLlmOk(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(mood);
  }, [mood, load]);

  function pickMood(next: FortuneMood) {
    setMood(next);
    localStorage.setItem(MOOD_STORAGE, next);
  }

  return (
    <section
      className={`home-fortune ${shake ? "home-fortune-shake" : ""}`}
      aria-label="今日饭运"
    >
      <div className="home-fortune-head">
        <p className="home-fortune-badge">今日饭运</p>
        {fortune ? (
          fortune.source === "deepseek" ? (
            <span className="home-fortune-ai">DeepSeek 求签</span>
          ) : (
            <span className="home-fortune-fallback">模板签</span>
          )
        ) : null}
        {llmOk === false ? (
          <span className="home-fortune-warn" title="在 apps/web/.env.local 配置 DEEPSEEK_API_KEY 后重启 dev">
            AI 未连接
          </span>
        ) : null}
      </div>

      <div className="home-fortune-moods" role="group" aria-label="此刻状态">
        {MOODS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => pickMood(m.id)}
            className={`home-mood-chip ${mood === m.id ? "home-mood-chip-active" : ""}`}
          >
            <span aria-hidden>{m.emoji}</span>
            {m.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="home-fortune-loading" aria-busy="true">
          <div className="home-fortune-score-row">
            <div className="h-11 w-12 shrink-0 animate-pulse border-2 border-[var(--ink)] bg-[var(--surface-muted)]" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-2.5 w-16 animate-pulse bg-[var(--surface-muted)]" />
              <div className="home-fortune-meter home-fortune-meter-skeleton" />
              <div className="h-3.5 w-4/5 animate-pulse bg-[var(--surface-muted)]" />
            </div>
          </div>
          <div className="home-fortune-lines space-y-2">
            <div className="h-3.5 w-11/12 animate-pulse bg-[var(--surface-muted)]" />
            <div className="h-3.5 w-3/4 animate-pulse bg-[var(--surface-muted)]" />
          </div>
          <p className="mt-2 text-xs font-bold text-[var(--ink-muted)]">饭神摇签中…</p>
        </div>
      ) : fortune ? (
        <>
          <div className="home-fortune-score-row">
            <span className="home-fortune-score">{fortune.score}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase text-[var(--ink-muted)]">饭运指数</p>
              <div className="home-fortune-meter">
                <div
                  className="home-fortune-meter-fill"
                  style={{ width: `${fortune.score}%` }}
                />
              </div>
              <p className="mt-2 text-sm font-bold leading-snug text-[var(--ink)]">
                {fortune.vibe}
              </p>
            </div>
          </div>

          <div className="home-fortune-lines">
            <p>
              <span className="home-fortune-yi">宜</span>
              {fortune.yi}
            </p>
            <p>
              <span className="home-fortune-ji">忌</span>
              {fortune.ji}
            </p>
            <p className="home-fortune-rec">
              推荐 <strong>{fortune.recommend}</strong>
            </p>
          </div>
        </>
      ) : null}

      <button
        type="button"
        disabled={loading}
        onClick={() => load(mood, true)}
        className="home-fortune-refresh"
      >
        {loading ? "求签中…" : "再摇一签"}
      </button>
    </section>
  );
}
