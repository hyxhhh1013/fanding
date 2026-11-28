"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { playPoke, playSeal, playSkip } from "@/lib/audio";
import type { Shop } from "@/lib/types";
import { shopMascot, shopShortName } from "@/lib/mascots";
import { PLACEHOLDER_IMAGE, shopImageUrl } from "@/lib/shop-images";

export function EliminationPicker({
  candidates,
  winnerId,
  onComplete,
  onSkip,
}: {
  candidates: Shop[];
  winnerId: string;
  onComplete: () => void;
  onSkip?: () => void;
}) {
  const [taps, setTaps] = useState<Record<string, number>>({});
  const [imgFails, setImgFails] = useState<Set<string>>(new Set());

  const losers = candidates.filter((s) => s.id !== winnerId);
  const allDone = losers.every((s) => (taps[s.id] ?? 0) >= 3);

  useEffect(() => {
    if (!allDone) return;
    playSeal();
    const timer = setTimeout(onComplete, 400);
    return () => clearTimeout(timer);
  }, [allDone, onComplete]);

  function tap(id: string) {
    if (id === winnerId) return;
    playPoke();
    setTaps((prev) => ({
      ...prev,
      [id]: Math.min(3, (prev[id] ?? 0) + 1),
    }));
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(10);
    }
  }

  return (
    <section className="elim-stage">
      <header className="elim-stage-head">
        <p className="elim-stage-badge">翻牌前</p>
        <h2 className="elim-stage-title">淘汰不想要的</h2>
        <p className="elim-stage-sub">连点三次戳掉，剩下的就是今晚</p>
      </header>

      <div className="elim-grid">
        {candidates.map((shop, i) => {
          const level = taps[shop.id] ?? 0;
          const isWinner = shop.id === winnerId;
          const isOut = !isWinner && level >= 3;
          const imgFailed = imgFails.has(shop.id);
          return (
            <motion.button
              key={shop.id}
              type="button"
              disabled={isWinner || isOut}
              onClick={() => tap(shop.id)}
              animate={{ scale: isOut ? 0.94 : 1, opacity: isOut ? 0.45 : 1 }}
              className={`elim-card ${isWinner ? "elim-card-winner" : ""} ${
                isOut ? "elim-card-out" : ""
              }`}
            >
              <div className="elim-card-media">
                {!imgFailed ? (
                  <img
                    src={shopImageUrl(shop)}
                    alt=""
                    onError={() => setImgFails((prev) => new Set(prev).add(shop.id))}
                    className="elim-card-image"
                  />
                ) : (
                  <span className="elim-card-emoji">{shopMascot(shop, i)}</span>
                )}
                {isOut ? (
                  <motion.span
                    initial={{ scale: 1.4, rotate: -12, opacity: 0 }}
                    animate={{ scale: 1, rotate: -8, opacity: 1 }}
                    className="elim-card-stamp"
                  >
                    今天不是你
                  </motion.span>
                ) : null}
              </div>
              <div className="elim-card-body">
                <p className="elim-card-name">{shopShortName(shop.name)}</p>
                <p className="elim-card-hint">
                  {isWinner
                    ? "饭神选中"
                    : isOut
                      ? "已淘汰"
                      : `再点 ${3 - level} 次`}
                </p>
                {!isWinner && !isOut ? (
                  <div className="elim-card-dots" aria-hidden>
                    {Array.from({ length: 3 }).map((_, dot) => (
                      <span
                        key={dot}
                        className={dot < level ? "elim-dot elim-dot-on" : "elim-dot"}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </motion.button>
          );
        })}
      </div>

      {onSkip ? (
        <button
          type="button"
          onClick={() => {
            playSkip();
            onSkip();
          }}
          className="elim-skip"
        >
          跳过动画，直接看结果
        </button>
      ) : null}
    </section>
  );
}
