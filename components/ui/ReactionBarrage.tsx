"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { REACTION_EMOJIS } from "@/lib/constants";
import type { PublicRoom, RoomReaction } from "@/lib/types";
import { postReaction } from "@/lib/client";
import { playTick } from "@/lib/audio";

type Floater = RoomReaction & { key: string };

export function ReactionBarrage({
  code,
  playerId,
  room,
  onUpdate,
}: {
  code: string;
  playerId: string;
  room: PublicRoom;
  onUpdate: (room: PublicRoom) => void;
}) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [sending, setSending] = useState(false);
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const r of room.reactions) {
      const key = `${r.player_id}-${r.created_at}`;
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      setFloaters((prev) => [...prev, { ...r, key }]);
      setTimeout(() => {
        setFloaters((prev) => prev.filter((f) => f.key !== key));
      }, 2800);
    }
  }, [room.reactions]);

  const mine = room.reactions.some((r) => r.player_id === playerId);

  async function send(emoji: string) {
    if (mine || sending) return;
    playTick();
    setSending(true);
    try {
      const next = await postReaction(code, playerId, emoji);
      onUpdate(next);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 z-10">
        <AnimatePresence>
          {floaters.map((f, i) => (
            <motion.span
              key={f.key}
              initial={{ opacity: 1, y: 0, x: `${20 + (i % 5) * 15}%` }}
              animate={{ opacity: 0, y: -120 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.5, ease: "easeOut" }}
              className="absolute bottom-0 text-3xl"
              style={{ left: `${10 + (i % 6) * 14}%` }}
            >
              {f.emoji}
              <span className="ml-1 text-xs font-bold text-[var(--ink-muted)]">
                {f.nickname}
              </span>
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      <p className="text-center text-xs font-black uppercase text-[var(--ink-muted)]">
        反应时间 · {room.reaction_seconds_left}s
      </p>
      <div className="mt-3 flex justify-center gap-2">
        {REACTION_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            disabled={mine || sending}
            onClick={() => send(emoji)}
            className="reaction-btn text-2xl disabled:opacity-40"
          >
            {emoji}
          </button>
        ))}
      </div>
      {mine ? (
        <p className="mt-2 text-center text-xs text-[var(--green)]">已发送，等大家…</p>
      ) : (
        <p className="mt-2 text-center text-xs text-[var(--ink-muted)]">
          选个表情，5 秒后定稿
        </p>
      )}
    </div>
  );
}
