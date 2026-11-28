"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/ui/AppShell";
import { BackNav } from "@/components/ui/BackNav";
import { Card } from "@/components/ui/Card";
import { EliminationPicker } from "@/components/ui/EliminationPicker";
import { FlipRevealCard } from "@/components/ui/FlipRevealCard";
import { NudgeToast } from "@/components/ui/NudgeToast";
import { PreferenceWizard } from "@/components/ui/PreferenceWizard";
import { ReactionBarrage } from "@/components/ui/ReactionBarrage";
import { SyncReveal } from "@/components/ui/SyncReveal";
import { VetoStamp } from "@/components/ui/VetoStamp";
import { RevealInsight } from "@/components/ui/RevealInsight";
import { LobbyKillTime } from "@/components/ui/LobbyKillTime";
import { RoomJoinQr } from "@/components/ui/RoomJoinQr";
import Link from "next/link";
import { PostConfirmHub } from "@/components/PostConfirmHub";
import { TipCard } from "@/components/ui/TipCard";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { playReveal, playSRReveal, playPunishment, playSeal, playConfirm, playVeto, playAction, playCopy, playJoin, playPoke, playTractor } from "@/lib/audio";
import { copyToClipboard } from "@/lib/clipboard";
import { roomPollInterval } from "@/lib/poll-interval";
import {
  FIELD_LABELS,
  FORTUNE_LABEL,
  LOBBY_EMPTY_HINT,
  NUDGE_TEMPLATES,
  ROLES,
  STORAGE_KEYS,
} from "@/lib/constants";
import type { PublicRoom } from "@/lib/types";
import { AvatarPicker } from "@/components/AvatarPicker";
import {
  confirmRoom,
  fetchCopyText,
  fetchRoom,
  joinRoom,
  nudgePlayer,
  revealRoom,
  startRoom,
  submitPreferences,
  vetoRoom,
} from "@/lib/client";
import { buildRoomJoinUrl, resolveJoinOrigin } from "@/lib/app-url";
import { resolveEffectivePlayerId } from "@/lib/resolve-player-id";

export function RoomClient({
  code,
  initialPlayerId,
}: {
  code: string;
  initialPlayerId: string | null;
}) {
  const [playerId, setPlayerId] = useState(initialPlayerId);

  useEffect(() => {
    if (initialPlayerId) {
      setPlayerId(initialPlayerId);
      return;
    }
    const saved = loadPlayerId(code);
    if (saved) setPlayerId(saved);
  }, [initialPlayerId, code]);
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [roomMissing, setRoomMissing] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copyText, setCopyText] = useState("");
  const [copied, setCopied] = useState(false);
  const [revealUnlocked, setRevealUnlocked] = useState(false);
  const [vetoStamp, setVetoStamp] = useState(false);

  // 扫码加入 — 内联表单状态
  const [joinNick, setJoinNick] = useState("");
  const [joinAvatar, setJoinAvatar] = useState("🍜");
  const [joining, setJoining] = useState(false);

  const effectivePlayerId = useMemo(
    () => resolveEffectivePlayerId(room, playerId),
    [room, playerId],
  );

  useEffect(() => {
    if (!room || !effectivePlayerId || effectivePlayerId === playerId) return;
    if (!playerId && room.max_players !== 1) return;
    setPlayerId(effectivePlayerId);
    savePlayerId(code, effectivePlayerId);
  }, [room, effectivePlayerId, playerId, code]);

  const me = room?.players.find((p) => p.id === effectivePlayerId);
  const submitted = me?.preference_submitted ?? false;
  const allPrefsIn =
    room != null && room.submitted_count >= Math.max(room.player_count, 1);
  const readyToReveal = room?.status === "REVEAL_READY" && (submitted || allPrefsIn);
  const isHost = me?.is_host ?? false;
  const reveal = room?.last_reveal;
  const prevStatus = useRef(room?.status);

  // 状态变化触发音效
  useEffect(() => {
    const prev = prevStatus.current;
    const curr = room?.status;
    prevStatus.current = curr;
    if (!curr || prev === curr) return;

    // 有结果揭晓 → 翻卡音效
    if (["RESULT_R1", "RESULT_R2"].includes(curr) && reveal) {
      if (reveal.rarity === "SR") playSRReveal();
      else playReveal();
    }
    // 惩罚餐
    if (curr === "FALLBACK") {
      playPunishment();
    }
    // 确认出发
    if (curr === "CONFIRMED" && prev !== "CONFIRMED") {
      playConfirm();
    }
    // 进入同步开饭
    if (curr === "REVEAL_READY" && prev !== "REVEAL_READY" && room && room.max_players > 1) {
      playTractor();
    }
  }, [room?.status, room?.max_players, reveal]);

  const refreshRoom = useCallback(async () => {
    try {
      const next = await fetchRoom(code);
      setRoom(next);
      setRoomMissing(false);
      setError("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "加载失败";
      if (msg.includes("房间不存在") || msg.includes("已过期")) {
        setRoomMissing(true);
        setRoom(null);
      }
      setError(msg);
    }
  }, [code]);

  useEffect(() => {
    refreshRoom();
    const timer = setInterval(refreshRoom, roomPollInterval(room?.status));
    return () => clearInterval(timer);
  }, [code, refreshRoom, room?.status]);

  useEffect(() => {
    if (room?.status === "CONFIRMED" && !copyText) {
      fetchCopyText(code).then(setCopyText).catch(() => undefined);
    }
  }, [room?.status, code, copyText]);

  useEffect(() => {
    if (playerId) {
      localStorage.setItem(STORAGE_KEYS.playerId(code), playerId);
    }
  }, [playerId, code]);

  useEffect(() => {
    if (!reveal) {
      setRevealUnlocked(false);
      return;
    }
    if (reveal.top3.length <= 1) setRevealUnlocked(true);
    else if (room?.max_players === 1) setRevealUnlocked(true);
    else if (room?.status === "REACTIONS" || room?.status === "CONFIRMED") {
      setRevealUnlocked(true);
    } else setRevealUnlocked(false);
  }, [reveal?.shop.id, room?.status, room?.max_players]);

  const handleSquishComplete = useCallback(() => setRevealUnlocked(true), []);

  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setLoading(true);
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "操作失败");
      return undefined;
    } finally {
      setLoading(false);
    }
  }

  async function handleInlineJoin() {
    if (!joinNick.trim() || joining) return;
    setJoining(true);
    setError("");
    try {
      const result = await joinRoom(code, { nickname: joinNick.trim(), avatar: joinAvatar });
      savePlayerId(code, result.player_id);
      setPlayerId(result.player_id);
      setRoom(result.room);
      playJoin();
    } catch (e) {
      setError(e instanceof Error ? e.message : "加入失败");
    } finally {
      setJoining(false);
    }
  }

  async function handleSubmitPrefs(prefs: Parameters<typeof submitPreferences>[2]) {
    const id = effectivePlayerId ?? playerId;
    if (!id) {
      setError("还没识别到你的身份，请从首页重新进入房间");
      return;
    }
    await run(async () => {
      const next = await submitPreferences(code, id, prefs);
      setRoom(next);
      playSeal();
      if (next.max_players === 1 && next.status === "REVEAL_READY") {
        const { room: revealed } = await revealRoom(code, id);
        setRoom(revealed);
      }
    });
  }

  async function handleReveal() {
    const id = effectivePlayerId ?? playerId;
    if (!id) {
      setError("还没识别到你的身份，请从首页重新进入房间");
      return;
    }
    playAction();
    await run(async () => {
      const { room: next } = await revealRoom(code, id);
      setRoom(next);
    });
  }

  async function handleVeto() {
    const id = effectivePlayerId ?? playerId;
    if (!id) return;
    await run(async () => {
      const next = await vetoRoom(code, id);
      setRoom(next);
      setVetoStamp(true);
      playVeto();
    });
  }

  async function handleConfirm() {
    const id = effectivePlayerId ?? playerId;
    if (!id) return;
    playAction();
    await run(async () => {
      const next = await confirmRoom(code, id);
      setRoom(next);
      setRevealUnlocked(true);
    });
  }

  async function handleStartEarly() {
    const id = effectivePlayerId ?? playerId;
    if (!id) return;
    playTractor();
    await run(async () => {
      const next = await startRoom(code, id);
      setRoom(next);
    });
  }

  async function handleNudge(toPlayerId: string) {
    const id = effectivePlayerId ?? playerId;
    if (!id) return;
    playPoke();
    const template = NUDGE_TEMPLATES[Math.floor(Math.random() * NUDGE_TEMPLATES.length)];
    if (!template) return;
    await run(async () => {
      const next = await nudgePlayer(code, id, toPlayerId, template.value);
      setRoom(next);
    });
  }

  async function handleCopy() {
    const text = copyText || (await fetchCopyText(code));
    setCopyText(text);
    const ok = await copyToClipboard(text);
    if (!ok) {
      setError("复制失败，请长按战报手动复制");
      return;
    }
    setCopied(true);
    playCopy();
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShareCopy() {
    const url = buildRoomJoinUrl(code, resolveJoinOrigin());
    const ok = await copyToClipboard(url);
    if (!ok) {
      setError("复制失败，请长按链接手动复制");
      return;
    }
    playCopy();
    setError("");
  }

  if (roomMissing) {
    return (
      <AppShell variant="room">
        <BackNav href="/" label="首页" className="mb-3" />
        <Card title="房间找不到了" subtitle="可能已过期或号输错了">
          <p className="text-sm text-[var(--ink-secondary)]">
            房间 {code} 不存在或已过期（约 2 小时）。让队长重新开一局吧。
          </p>
          <Link href="/" className="btn-primary mt-4 block py-3 text-center text-sm">
            回首页开新局
          </Link>
        </Card>
      </AppShell>
    );
  }

  if (!room) {
    return (
      <AppShell>
        <div className="loading-pulse flex min-h-[60vh] items-center justify-center text-[var(--ink-muted)]">
          加载中…
        </div>
      </AppShell>
    );
  }


  const showSquish =
    reveal &&
    reveal.top3.length > 1 &&
    !revealUnlocked &&
    !["CONFIRMED", "REACTIONS"].includes(room.status);

  const showResult =
    reveal &&
    revealUnlocked &&
    ["RESULT_R1", "RESULT_R2", "FALLBACK", "REACTIONS"].includes(room.status);

  const showTripHub = reveal != null && room.status === "CONFIRMED";

  const canNudge =
    effectivePlayerId && ["PREFERENCES", "WAITING"].includes(room.status);

  const showRoomQr =
    room.max_players > 1 && room.players.length < room.max_players;

  const showLobbyKillTime =
    effectivePlayerId != null &&
    ["WAITING", "PREFERENCES"].includes(room.status);

  const showPrefWizard =
    effectivePlayerId != null &&
    ["PREFERENCES", "WAITING"].includes(room.status) &&
    !submitted &&
    !allPrefsIn;

  const roomCardSubtitle =
    showPrefWizard
      ? "4 步封卷 · 填写偏好"
      : readyToReveal
        ? room.max_players === 1
          ? "单人试玩 · 饭神揭晓"
          : `${room.player_count} 人 · 同步开饭`
        : `${room.player_count}/${room.max_players} 人 · ${room.max_players === 1 ? "单人试玩" : FORTUNE_LABEL}`;

  return (
    <AppShell variant="room">
      <div className="room-page-scroll">
      <BackNav href="/" label="首页" className="mb-3" />
      <div
        className={`room-page${showLobbyKillTime && effectivePlayerId ? " room-page--with-side" : ""}`}
      >
        <div className={`room-page-main${showResult ? " room-page-main-reveal" : ""}`}>
      <NudgeToast nudges={room.nudges} playerId={effectivePlayerId} />

      <Card
        className="room-room-card"
        title={room.max_players > 1 ? "组队饭局" : "单人试玩"}
        subtitle={roomCardSubtitle}
        headerExtra={
          room.max_players === 1 ? (
            <p className="mt-1.5 font-mono text-2xl font-bold tracking-[0.2em] text-[var(--accent)]">
              {room.code}
            </p>
          ) : null
        }
      >
        {room.max_players > 1 ? (
          <div className="room-multi-board">
            <div
              className={`room-multi-invite${showRoomQr ? "" : " room-multi-invite--full"}`}
            >
              {showRoomQr ? (
                <div className="room-multi-qr">
                  <p className="room-multi-qr-label">扫码进房</p>
                  <RoomJoinQr code={code} />
                  <p className="room-multi-qr-tip">扫一扫上车</p>
                </div>
              ) : null}
              <div className="room-multi-meta">
                <div className="room-multi-meta-head">
                  <p className="room-multi-code">{room.code}</p>
                  <span className="room-multi-badge">
                    {room.players.length}/{room.max_players}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleShareCopy}
                  className="room-multi-copy"
                >
                  {copied ? "已复制 ✓" : "复制链接 · 发给室友"}
                </button>
                {showRoomQr ? (
                  <p className="room-multi-hint">把链接丢群里，或让室友扫左侧码</p>
                ) : (
                  <p className="room-multi-hint">人齐了，等大家交卷</p>
                )}
              </div>
            </div>

            <div className="room-multi-roster">
              {room.players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`room-slot${p.id === effectivePlayerId ? " room-slot-me" : ""}`}
                >
                  <span className="room-slot-avatar">{p.avatar}</span>
                  <div className="room-slot-body">
                    <p className="room-slot-name">
                      {FIELD_LABELS[idx] ?? `${idx + 1} 号`} · {p.nickname}
                      {p.is_host ? (
                        <span className="room-slot-host">队长</span>
                      ) : null}
                    </p>
                    <p className="room-slot-meta">
                      {ROLES[p.role].label} ·{" "}
                      {p.preference_submitted ? "已交卷" : "还没填"}
                    </p>
                  </div>
                  {p.preference_submitted ? (
                    <span className="room-slot-done">✓</span>
                  ) : canNudge && p.id !== effectivePlayerId ? (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleNudge(p.id)}
                      className="nudge-btn room-slot-nudge"
                    >
                      戳
                    </button>
                  ) : null}
                </div>
              ))}
              {Array.from({ length: room.max_players - room.players.length }).map(
                (_, i) => (
                  <div key={`empty-${i}`} className="room-slot room-slot-empty">
                    {LOBBY_EMPTY_HINT}
                  </div>
                ),
              )}
            </div>

            <div className="room-multi-status">
              <div className="room-multi-fortune">
                <div className="fortune-track room-multi-fortune-track">
                  <motion.div
                    className="fortune-fill"
                    animate={{ width: `${room.fortune_percent}%` }}
                    transition={{ duration: 0.35 }}
                  />
                </div>
                <span className="room-multi-fortune-label">
                  饭运 {room.fortune_percent}%
                </span>
              </div>
              {isHost &&
              room.status === "WAITING" &&
              room.player_count >= 2 ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleStartEarly}
                  className="btn-primary room-multi-start"
                >
                  人齐了，开始
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            {room.max_players > 1 ? (
              <button
                type="button"
                onClick={handleShareCopy}
                className="mb-4 w-full text-center text-xs font-medium text-[var(--accent)]"
              >
                {copied ? "已复制 ✓" : "复制链接 · 发给室友"}
              </button>
            ) : null}

            <div className="space-y-2">
              {room.players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`player-row flex items-center gap-3 px-3 py-2.5 ${
                    p.id === effectivePlayerId ? "player-row-me" : ""
                  }`}
                >
                  <span className="text-2xl">{p.avatar}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {FIELD_LABELS[idx] ?? `${idx + 1} 号`} · {p.nickname}
                      {p.is_host ? (
                        <span className="ml-1 text-xs font-normal text-[var(--ink-muted)]">
                          队长
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {ROLES[p.role].label} ·{" "}
                      {p.preference_submitted ? "已交卷" : "还没填"}
                    </p>
                  </div>
                  {p.preference_submitted ? (
                    <span className="text-xs text-[var(--green)]">✓</span>
                  ) : canNudge && p.id !== effectivePlayerId ? (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleNudge(p.id)}
                      className="nudge-btn shrink-0"
                    >
                      戳
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-4">
              <div className="fortune-track">
                <motion.div
                  className="fortune-fill"
                  animate={{ width: `${room.fortune_percent}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
              <p className="mt-1.5 text-center text-xs text-[var(--ink-muted)]">
                饭运 {room.fortune_percent}%
              </p>
            </div>

            {isHost && room.status === "WAITING" ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleStartEarly}
                className="btn-primary mt-4 w-full py-2.5 text-sm"
              >
                人齐了，开始
              </button>
            ) : null}
          </>
        )}

        {!effectivePlayerId && room.max_players !== 1 ? (
          <div className="room-card-panel">
            <p className="room-card-panel-label">加入饭局</p>
            <div className="mb-4">
              <p className="text-sm font-bold uppercase text-[var(--ink)]">你在寝室叫啥</p>
              <input
                value={joinNick}
                onChange={(e) => setJoinNick(e.target.value)}
                maxLength={8}
                placeholder="张三 / 胖虎"
                className="input-field mt-1"
                onKeyDown={(e) => { if (e.key === "Enter") handleInlineJoin(); }}
              />
            </div>
            <div className="mb-4">
              <p className="text-sm font-bold uppercase text-[var(--ink)]">选个皮肤</p>
              <div className="mt-1">
                <AvatarPicker value={joinAvatar} onChange={setJoinAvatar} />
              </div>
            </div>
            <button
              type="button"
              disabled={joining || !joinNick.trim()}
              onClick={handleInlineJoin}
              className="btn-primary w-full py-4 text-xl"
            >
              {joining ? "加入中…" : "跳上拖拉机"}
            </button>
          </div>
        ) : null}

        {showPrefWizard ? (
          <div className="room-card-panel">
            <PreferenceWizard
              disabled={room.status === "WAITING"}
              loading={loading}
              onSubmit={handleSubmitPrefs}
            />
          </div>
        ) : null}

        {effectivePlayerId && readyToReveal ? (
          <div className="room-card-panel">
            {room.max_players === 1 ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleReveal}
                className="btn-primary w-full py-4 text-lg"
              >
                {loading ? "饭神翻牌中…" : "饭神揭晓 →"}
              </button>
            ) : (
              <SyncReveal
                code={code}
                playerId={effectivePlayerId}
                room={room}
                loading={loading}
                embedded
                onReveal={handleReveal}
                onRefresh={refreshRoom}
              />
            )}
          </div>
        ) : null}

        {effectivePlayerId && submitted && !reveal && room.status === "PREFERENCES" ? (
          <div className="room-card-panel">
            <p className="text-center text-sm text-[var(--ink-secondary)]">
              你已经交卷了，等大家填完一起揭晓。没交卷的可以直接戳 TA，右侧还能发弹幕打发时间。
            </p>
          </div>
        ) : null}
      </Card>

      <div className="mt-3 room-fortune-tip">
        <TipCard
          input={{
            budget: undefined,
            spicy: undefined,
            distance: undefined,
            shopName: reveal?.shop.name,
          }}
        />
      </div>

      {error ? (
        <div className="mt-3 border border-red-700 bg-red-100 px-3 py-2 text-xs font-bold text-red-800">
          {error}
        </div>
      ) : null}

      {showSquish && reveal ? (
        <EliminationPicker
          candidates={reveal.top3}
          winnerId={reveal.shop.id}
          onComplete={handleSquishComplete}
          onSkip={handleSquishComplete}
        />
      ) : null}

      {showResult && reveal ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="room-reveal-stage"
        >
          <div className="room-reveal-flip">
            <FlipRevealCard
              shop={reveal.shop}
              score={reveal.score}
              rarity={reveal.rarity}
              reason={reveal.reason}
              fallback={room.status === "FALLBACK"}
            />
          </div>

          <div className="room-reveal-side">
            <RevealInsight
              code={code}
              insightKey={`${reveal.round}-${reveal.shop.id}`}
            />

            {room.status === "RESULT_R1" ? (
              <div className="room-reveal-actions">
                <button
                  type="button"
                  disabled={loading || me?.veto_used}
                  onClick={handleVeto}
                  className="btn-secondary flex-1 py-2.5 text-xs disabled:opacity-40"
                >
                  {me?.veto_used ? "否决已用" : "换一家"}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleConfirm}
                  className="btn-primary flex-[2] py-2.5 text-xs"
                >
                  就这家
                </button>
              </div>
            ) : null}

            {(room.status === "RESULT_R2" || room.status === "FALLBACK") && (
              <button
                type="button"
                disabled={loading}
                onClick={handleConfirm}
                className="btn-primary room-reveal-actions-single"
              >
                就这家，出发
              </button>
            )}

            {room.status === "REACTIONS" && effectivePlayerId ? (
              <div className="room-reveal-reactions">
                <ReactionBarrage
                  code={code}
                  playerId={effectivePlayerId}
                  room={room}
                  onUpdate={setRoom}
                />
              </div>
            ) : null}
          </div>
        </motion.section>
      ) : null}

      {showTripHub && reveal ? (
        <PostConfirmHub
          shop={reveal.shop}
          playerId={effectivePlayerId}
          copyText={copyText}
          copied={copied}
          onCopy={handleCopy}
          score={reveal.score}
          rarity={reveal.rarity}
        />
      ) : null}

      <VetoStamp show={vetoStamp} onDone={() => setVetoStamp(false)} />

      <div className="mt-6 text-center">
        <SoundToggle />
      </div>
        </div>

        {showLobbyKillTime && effectivePlayerId ? (
          <aside className="room-page-side">
            <LobbyKillTime
              code={code}
              playerId={effectivePlayerId}
              room={room}
              onUpdate={setRoom}
            />
          </aside>
        ) : null}
      </div>
      </div>
    </AppShell>
  );
}

export function savePlayerId(code: string, playerId: string) {
  localStorage.setItem(STORAGE_KEYS.playerId(code), playerId);
}

export function loadPlayerId(code: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.playerId(code));
}
