"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CAMPUS_QUIPS,
  LOBBY_BARRAGE_CHIPS,
  SLOT_NAMES,
  pickCampusQuip,
} from "@/lib/constants";
import { postLobbyBarrage } from "@/lib/client";
import { playAction, playSelect, playTick } from "@/lib/audio";
import type { PublicRoom, RoomLobbyBarrage } from "@/lib/types";
import { Card } from "@/components/ui/Card";

type Floater = RoomLobbyBarrage & { key: string };

export function LobbyKillTime({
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
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [roulette, setRoulette] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [quip, setQuip] = useState(() => pickCampusQuip());
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const b of room.lobby_barrages ?? []) {
      if (seen.current.has(b.id)) continue;
      seen.current.add(b.id);
      setFloaters((prev) => [...prev.slice(-14), { ...b, key: b.id }]);
      window.setTimeout(() => {
        setFloaters((prev) => prev.filter((f) => f.key !== b.id));
      }, 9000);
    }
  }, [room.lobby_barrages]);

  const send = useCallback(
    async (payload: string) => {
      const trimmed = payload.trim();
      if (!trimmed || sending) return;
      playTick();
      setSending(true);
      setError("");
      try {
        const next = await postLobbyBarrage(code, playerId, trimmed);
        onUpdate(next);
        setText("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "发送失败");
      } finally {
        setSending(false);
      }
    },
    [code, onUpdate, playerId, sending],
  );

  function spinRoulette() {
    if (spinning) return;
    playAction();
    setSpinning(true);
    let ticks = 0;
    const timer = window.setInterval(() => {
      setRoulette(SLOT_NAMES[Math.floor(Math.random() * SLOT_NAMES.length)]);
      ticks += 1;
      if (ticks >= 12) {
        window.clearInterval(timer);
        setSpinning(false);
      }
    }, 90);
  }

  return (
    <Card className="lobby-kill-card" title="等交卷消遣" subtitle="弹幕 · 转盘 · 疯话">
      <div className="lobby-barrage-river" aria-live="polite">
        <AnimatePresence>
          {floaters.map((f, i) => (
            <motion.div
              key={f.key}
              initial={{ opacity: 0, x: "100%" }}
              animate={{ opacity: 1, x: "-120%" }}
              exit={{ opacity: 0 }}
              transition={{ duration: 8, ease: "linear" }}
              className="lobby-barrage-fly"
              style={{ top: `${12 + (i % 4) * 22}%` }}
            >
              <span className="lobby-barrage-avatar">{f.avatar}</span>
              <span className="lobby-barrage-name">{f.nickname}</span>
              {f.text}
            </motion.div>
          ))}
        </AnimatePresence>
        {floaters.length === 0 ? (
          <p className="lobby-barrage-empty">还没人开喷，先发一条？</p>
        ) : null}
      </div>

      <div className="lobby-chip-row">
        {LOBBY_BARRAGE_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={sending}
            onClick={() => send(chip)}
            className="lobby-chip"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="lobby-send-row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={24}
          placeholder="发一条寝室弹幕…"
          className="input-field lobby-send-input"
          onKeyDown={(e) => {
            if (e.key === "Enter") send(text);
          }}
        />
        <button
          type="button"
          disabled={sending || !text.trim()}
          onClick={() => send(text)}
          className="btn-primary lobby-send-btn"
        >
          发
        </button>
      </div>

      {error ? <p className="lobby-kill-error">{error}</p> : null}

      <div className="lobby-mini-grid">
        <div className="lobby-mini-card">
          <p className="lobby-mini-label">饭神转盘</p>
          <p className="lobby-mini-value">{roulette ?? "点一下"}</p>
          <button
            type="button"
            disabled={spinning}
            onClick={spinRoulette}
            className="btn-secondary w-full py-2 text-xs"
          >
            {spinning ? "转圈中…" : "转一个"}
          </button>
        </div>
        <div className="lobby-mini-card">
          <p className="lobby-mini-label">寝室疯话</p>
          <p className="lobby-mini-quip">{quip}</p>
          <button
            type="button"
            onClick={() => {
              playSelect();
              setQuip(pickCampusQuip());
            }}
            className="btn-secondary w-full py-2 text-xs"
          >
            换一句
          </button>
        </div>
      </div>

      <p className="lobby-kill-hint">
        已交卷 {room.submitted_count}/{room.player_count} · 弹幕全员可见
      </p>
    </Card>
  );
}
