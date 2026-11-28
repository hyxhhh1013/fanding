"use client";

import { useMemo } from "react";
import {
  CAMPUS_QUIPS,
  NUDGE_TEMPLATES,
  REACTION_EMOJIS,
  SLOT_NAMES,
} from "@/lib/constants";

type DanmakuItem = {
  id: string;
  text: string;
  lane: number;
  duration: number;
  delay: number;
};

const LANE_COUNT = 8;
const MAX_ITEMS = 16;

function buildItems(): DanmakuItem[] {
  const phrases = [
    ...CAMPUS_QUIPS,
    ...SLOT_NAMES.map((name) => `今晚 ${name}？`),
    ...NUDGE_TEMPLATES.map((t) => t.message),
    "吃什么吃什么吃什么",
    "饭运加载中…",
    "别纠结了开一局",
  ];

  return phrases.slice(0, MAX_ITEMS).map((text, index) => {
    const emoji = REACTION_EMOJIS[index % REACTION_EMOJIS.length];
    const display = index % 3 === 0 ? `${emoji} ${text}` : text;
    return {
      id: `d-${index}`,
      text: display,
      lane: index % LANE_COUNT,
      duration: 10 + (index % 4) * 2,
      delay: (index * 1.35) % 12,
    };
  });
}

export function HomeDanmaku() {
  const items = useMemo(() => buildItems(), []);

  return (
    <div className="danmaku-bg-lane" aria-hidden>
      {items.map((item) => (
        <span
          key={item.id}
          className="danmaku-bg-item"
          style={{
            top: `${8 + item.lane * (84 / (LANE_COUNT - 1))}%`,
            animationDuration: `${item.duration}s`,
            animationDelay: `${item.delay}s`,
          }}
        >
          {item.text}
        </span>
      ))}
    </div>
  );
}
