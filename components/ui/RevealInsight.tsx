"use client";

import { useEffect, useState } from "react";
import { fetchRevealInsight } from "@/lib/client";
import type { RevealInsight as Insight } from "@/lib/llm/types";

export function RevealInsight({
  code,
  insightKey,
}: {
  code: string;
  insightKey: string;
}) {
  const [insight, setInsight] = useState<Insight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(false);
    setInsight(null);

    fetchRevealInsight(code)
      .then((data) => {
        if (alive) setInsight(data);
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [code, insightKey]);

  if (loading) {
    return (
      <div className="reveal-insight reveal-insight-loading">
        <p className="reveal-insight-status">饭神正在写判词…</p>
        <div className="reveal-insight-skeleton" />
      </div>
    );
  }

  if (error || !insight) return null;

  return (
    <div className="reveal-insight">
      <div className="reveal-insight-head">
        <p className="reveal-insight-label">饭神详解</p>
        {insight.source === "deepseek" ? (
          <span className="reveal-insight-source">DeepSeek</span>
        ) : null}
      </div>
      <p className="reveal-insight-verdict">{insight.verdict}</p>
      {insight.tradeoffs.length > 0 ? (
        <ul className="reveal-insight-tradeoffs">
          {insight.tradeoffs.map((t) => (
            <li key={t}>· {t}</li>
          ))}
        </ul>
      ) : null}
      {insight.tips.length > 0 ? (
        <p className="reveal-insight-tip">💡 {insight.tips[0]}</p>
      ) : null}
    </div>
  );
}
