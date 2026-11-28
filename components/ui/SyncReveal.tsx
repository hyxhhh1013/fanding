"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PublicRoom } from "@/lib/types";
import { minTapRequired } from "@/lib/reveal-tap";
import { revealTapRoom } from "@/lib/client";
import { playAction, playPerfect, playTractorRev } from "@/lib/audio";

function PerfectOverlay({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: [0, 0.7, 0], scale: [0.92, 1, 1.04] }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute inset-4 border-[8px] border-[var(--gold)] shadow-[0_0_60px_rgb(201_162_39_/_0.5)]"
          />
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.3, opacity: 0 }}
            transition={{ duration: 0.45, type: "spring", stiffness: 400 }}
            className="relative z-10 border-4 border-[var(--gold)] bg-[var(--ink)] px-8 py-4 text-center shadow-[8px_8px_0px_#A3262A]"
          >
            <span className="text-3xl font-black tracking-[0.15em] text-[var(--gold)]">
              饭运共鸣！
            </span>
            <p className="mt-1 text-xs font-bold uppercase text-[var(--gold)]/70">
              全员同步 · Perfect
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function SyncReveal({
  code,
  playerId,
  room,
  loading,
  embedded = false,
  onReveal,
  onRefresh,
}: {
  code: string;
  playerId: string;
  room: PublicRoom;
  loading: boolean;
  embedded?: boolean;
  onReveal: () => void;
  onRefresh: () => void;
}) {
  const [tapping, setTapping] = useState(false);
  const [showPerfect, setShowPerfect] = useState(false);
  const tapped = room.reveal_tap_player_ids.includes(playerId);
  const minRequired = minTapRequired(room.player_count);
  const perfect = room.reveal_perfect;
  const syncPercent = Math.round((room.reveal_tap_count / Math.max(room.player_count, 1)) * 100);
  const syncTimedOut =
    Boolean(room.reveal_tap_started_at) &&
    !room.reveal_can_fire &&
    room.reveal_tap_seconds_left <= 0;

  useEffect(() => {
    if (!room.reveal_tap_started_at || room.reveal_can_fire) return;
    const timer = setInterval(onRefresh, 800);
    return () => clearInterval(timer);
  }, [room.reveal_tap_started_at, room.reveal_can_fire, onRefresh]);

  useEffect(() => {
    if (perfect && !showPerfect) {
      setShowPerfect(true);
      playPerfect();
      const timer = setTimeout(() => setShowPerfect(false), 1800);
      return () => clearTimeout(timer);
    }
  }, [perfect, showPerfect]);

  async function handleTap() {
    if (tapped || tapping) return;
    setTapping(true);
    playTractorRev();
    try {
      await revealTapRoom(code, playerId);
      onRefresh();
    } finally {
      setTapping(false);
    }
  }

  return (
    <>
      <PerfectOverlay show={showPerfect} />

      <section
        className={`sync-reveal-stage${embedded ? " sync-reveal-embedded" : ""}`}
      >
        {!embedded ? (
          <header className="sync-reveal-head">
            <p className="sync-reveal-badge">同步开饭</p>
            <h2 className="sync-reveal-title">一起拉动引擎</h2>
            <p className="sync-reveal-sub">
              5 秒内至少 {minRequired} 人同步
              {room.reveal_tap_started_at ? (
                <span className="sync-reveal-timer"> · {room.reveal_tap_seconds_left}s</span>
              ) : null}
            </p>
          </header>
        ) : (
          <p className="sync-reveal-sub sync-reveal-sub-embedded">
            5 秒内至少 {minRequired} 人同步拉动引擎
            {room.reveal_tap_started_at ? (
              <span className="sync-reveal-timer"> · {room.reveal_tap_seconds_left}s</span>
            ) : null}
          </p>
        )}

        <div className="sync-reveal-meter">
          <div className="sync-reveal-meter-fill" style={{ width: `${syncPercent}%` }} />
        </div>
        <p className="sync-reveal-rate">
          引擎同步率 {room.reveal_tap_count}/{room.player_count}
          {perfect ? <span className="sync-reveal-perfect"> · PERFECT!</span> : null}
        </p>

        <div className="sync-reveal-roster">
          {room.players.map((p) => {
            const hit = room.reveal_tap_player_ids.includes(p.id);
            return (
              <motion.div
                key={p.id}
                animate={hit ? { scale: [1, 1.12, 1] } : {}}
                transition={{ duration: 0.3 }}
                className={`sync-reveal-player ${hit ? "sync-reveal-player-on" : ""}`}
              >
                <span className="sync-reveal-avatar">{p.avatar}</span>
                <span className="sync-reveal-name">{p.nickname}</span>
                <span className="sync-reveal-state">{hit ? "ON" : "…"}</span>
              </motion.div>
            );
          })}
        </div>

        {!tapped ? (
          <button
            type="button"
            disabled={tapping}
            onClick={handleTap}
            className="btn-primary sync-reveal-pull"
          >
            {tapping ? "启动中…" : "拉动引擎！"}
          </button>
        ) : (
          <p className="sync-reveal-done">已拉动引擎 ✓</p>
        )}

        {syncTimedOut ? (
          <p className="sync-reveal-retry">人数不够，马上重置 — 大家再拉一次！</p>
        ) : null}

        {room.reveal_can_fire ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              playAction();
              onReveal();
            }}
            className="btn-primary sync-reveal-fire"
          >
            {loading ? "饭神翻牌中…" : "饭神揭晓 →"}
          </button>
        ) : null}
      </section>
    </>
  );
}
