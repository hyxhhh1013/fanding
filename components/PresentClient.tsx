"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { fetchRoom } from "@/lib/client";
import { roomPollInterval } from "@/lib/poll-interval";
import type { PublicRoom } from "@/lib/types";
import { APP_NAME, TAGLINE } from "@/lib/constants";
import { buildRoomJoinUrl, resolveJoinOrigin } from "@/lib/app-url";

const STATUS_LABEL: Record<string, string> = {
  WAITING: "等人进房",
  PREFERENCES: "填写偏好中",
  REVEAL_READY: "准备同步开饭",
  RESULT_R1: "第一轮结果 · 可否决",
  RESULT_R2: "第二轮结果 · 定稿前",
  FALLBACK: "惩罚餐判决",
  REACTIONS: "最后 5 秒反应",
  CONFIRMED: "饭定了，出发",
  CLOSED: "已结束",
};

export function PresentClient({ code }: { code: string }) {
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [joinUrl, setJoinUrl] = useState(buildRoomJoinUrl(code));

  useEffect(() => {
    setJoinUrl(buildRoomJoinUrl(code, resolveJoinOrigin()));
  }, [code]);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const next = await fetchRoom(code);
        if (alive) {
          setRoom(next);
          setLoadError(false);
        }
      } catch {
        if (alive) {
          setRoom(null);
          setLoadError(true);
        }
      }
    }
    load();
    const timer = setInterval(load, roomPollInterval(room?.status) || 1000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [code, room?.status]);

  if (loadError) {
    return (
      <div className="present-bg flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-white/80">
        <p className="text-xl font-bold">房间 {code} 不存在或已过期</p>
        <Link href="/" className="rounded-xl bg-white/15 px-6 py-3 text-sm font-semibold text-white">
          回首页
        </Link>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="present-bg present-page present-page-loading">
        <p className="present-loading-text">加载饭局 {code}…</p>
      </div>
    );
  }

  const showJoinCta =
    room.status === "WAITING" || room.players.length < room.max_players;
  const confirmed = room.status === "CONFIRMED";
  const emptySeats = Math.max(0, room.max_players - room.players.length);

  return (
    <div className="present-bg present-page">
      <header className="present-header">
        <div className="present-header-brand">
          <span className="present-eyebrow">饭局大屏</span>
          <span className="present-brand">{APP_NAME}</span>
          <span className="present-tagline">{TAGLINE}</span>
        </div>

        <div className="present-header-status">
          <span className="present-status-pill">
            {STATUS_LABEL[room.status] ?? room.status}
          </span>
          {room.round === 2 && room.status === "REVEAL_READY" ? (
            <span className="present-status-sub">否决后第二轮 · 重新同步开饭</span>
          ) : null}
        </div>

        <nav className="present-nav" aria-label="投屏导航">
          <Link href={`/r/${code}`} className="present-nav-link">
            ← 回房间
          </Link>
          <Link href="/" className="present-nav-link">
            首页
          </Link>
        </nav>
      </header>

      <div className="present-stage">
        <section className="present-board">
          <div className="present-board-core">
            <div className="present-code-block">
              <p className="present-code-label">房间号</p>
              <h2 className="present-code">{room.code}</h2>
              {showJoinCta ? (
                <p className="present-code-hint">扫右侧码进房 · 60 秒定一家店</p>
              ) : null}
            </div>

            <div className="present-roster">
              <div className="present-roster-head">
                <p className="present-roster-label">饭局席位</p>
                <p className="present-roster-count">
                  {room.players.length}/{room.max_players} 人
                </p>
              </div>
              <div
                className="present-players"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(room.max_players, 4)}, minmax(0, 1fr))`,
                }}
              >
                {room.players.map((p) => (
                  <div key={p.id} className="present-player">
                    <div className="present-player-avatar">{p.avatar}</div>
                    <p className="present-player-name">{p.nickname}</p>
                    <p className="present-player-meta">
                      {p.preference_submitted ? "已交卷" : "未交卷"}
                      {p.confirmed ? " · 已确认" : ""}
                    </p>
                  </div>
                ))}
                {Array.from({ length: emptySeats }).map((_, i) => (
                  <div key={`empty-${i}`} className="present-player present-player-empty">
                    <div className="present-player-avatar">＋</div>
                    <p className="present-player-name">虚位以待</p>
                    <p className="present-player-meta">扫码进房</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="present-board-foot">
            <div className="present-fortune">
              <div className="present-fortune-track">
                <div
                  className="present-fortune-fill"
                  style={{ width: `${room.fortune_percent}%` }}
                />
              </div>
              <span className="present-fortune-label">饭运 {room.fortune_percent}%</span>
              <span className="present-fortune-label">
                {room.submitted_count}/{room.player_count} 已交卷
              </span>
            </div>

            {room.status === "REVEAL_READY" ? (
              <p className="present-reveal-ready">
                同步开饭 {room.reveal_tap_count}/{room.player_count}
                {room.reveal_perfect ? " · Perfect" : ""}
              </p>
            ) : null}

            {room.last_reveal ? (
              <div
                className={`present-reveal ${confirmed ? "present-reveal-confirmed" : ""}`}
              >
                <p className="present-reveal-eyebrow">
                  {confirmed ? "今晚就吃这家" : "饭神选中"}
                </p>
                <p className="present-reveal-shop">{room.last_reveal.shop.name}</p>
                <p className="present-reveal-meta">
                  {room.last_reveal.rarity} · {room.last_reveal.score}% 匹配
                </p>
                {confirmed ? (
                  <p className="present-reveal-go">饭定了 · 出发吧</p>
                ) : null}
              </div>
            ) : null}

            {room.status === "REACTIONS" ? (
              <div className="present-reactions">
                <p className="present-reactions-label">
                  弹幕反应 · 还剩 {room.reaction_seconds_left}s
                </p>
                <div className="present-reactions-list">
                  {room.reactions.map((r) => (
                    <span
                      key={`${r.player_id}-${r.created_at}`}
                      className="present-reaction-chip"
                    >
                      {r.emoji} {r.nickname}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <aside className="present-qr-panel">
          <p className="present-qr-title">扫码进房</p>
          <p className="present-qr-count">
            {room.players.length}/{room.max_players} 人
          </p>
          <div className="present-qr-wrap">
            <QRCodeSVG value={joinUrl} size={200} level="M" />
          </div>
          <p className="present-qr-url">{joinUrl}</p>
          <p className="present-qr-code">{room.code}</p>
          {showJoinCta ? (
            <p className="present-qr-tip">手机扫一扫 · 立刻上车</p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
