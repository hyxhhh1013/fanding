"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AvatarPicker } from "@/components/AvatarPicker";
import { AppShell } from "@/components/ui/AppShell";
import { BackNav } from "@/components/ui/BackNav";
import { Card, FieldLabel } from "@/components/ui/Card";
import { HomeDanmaku } from "@/components/ui/HomeDanmaku";
import { HomeCampusDeco } from "@/components/ui/HomeCampusDeco";
import { HomeFortuneCard } from "@/components/ui/HomeFortuneCard";
import { HomeZonePicker } from "@/components/ui/HomeZonePicker";
import { savePlayerId } from "@/components/RoomClient";
import { APP_BADGE, APP_NAME, TAGLINE, pickCampusQuip } from "@/lib/constants";
import { createRoom, joinRoom } from "@/lib/client";
import { playAction, playJoin, playSelect, playTractor } from "@/lib/audio";

export function HomeClient() {
  const router = useRouter();
  const [quip, setQuip] = useState<string | null>(null);
  useEffect(() => {
    setQuip(pickCampusQuip());
  }, []);
  const [mode, setMode] = useState<"home" | "create" | "join">("home");
  const [maxPlayers, setMaxPlayers] = useState<1 | 2 | 3 | 4>(4);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState("🍜");
  const [roomCode, setRoomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSoloTry() {
    setLoading(true);
    setError("");
    try {
      const data = await createRoom({
        max_players: 1,
        nickname: nickname.trim() || "试玩",
        avatar,
      });
      savePlayerId(data.code, data.host_player_id);
      playTractor();
      await new Promise((r) => setTimeout(r, 750));
      router.push(`/r/${data.code}?pid=${data.host_player_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "创建失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!nickname.trim()) {
      setError("填个昵称吧");
      return;
    }
    playAction();
    setLoading(true);
    setError("");
    try {
      const data = await createRoom({
        max_players: maxPlayers,
        nickname: nickname.trim(),
        avatar,
      });
      savePlayerId(data.code, data.host_player_id);
      playTractor();
      await new Promise((r) => setTimeout(r, 750));
      router.push(`/r/${data.code}?pid=${data.host_player_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "创建失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!nickname.trim() || !roomCode.trim()) {
      setError("房间码和昵称都要填");
      return;
    }
    playJoin();
    setLoading(true);
    setError("");
    try {
      const data = await joinRoom(roomCode.trim().toUpperCase(), {
        nickname: nickname.trim(),
        avatar,
      });
      const joinedCode = roomCode.trim().toUpperCase();
      savePlayerId(joinedCode, data.player_id);
      playTractor();
      await new Promise((r) => setTimeout(r, 750));
      router.push(`/r/${joinedCode}?pid=${data.player_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加入失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell variant="home" footer="饭定了 · 拒绝内耗，启动拖拉机">
      <div className="home-page">
        {mode === "home" ? <HomeDanmaku /> : null}
        {mode === "home" ? <HomeCampusDeco /> : null}
        <div className="home-page-inner">
          <div
            className={`home-layout ${mode === "home" ? "home-layout-ready" : "home-layout-form"}`}
          >
            <div className="home-layout-hero">
              {mode === "home" ? (
                <div className="home-hero-band">
                  <header className="home-hero">
                    <span className="home-badge">{APP_BADGE}</span>
                    <h1 className="home-title">{APP_NAME}</h1>
                    <p className="home-tagline">{TAGLINE}</p>

                    {/* 新增：拖拉机机型参数小组件 */}
                    <div className="home-spec-box mx-auto lg:mx-0 mt-4 max-w-xs border-2 border-[var(--ink)] bg-[var(--surface-muted)] p-2 text-left shadow-[2px_2px_0px_#09090B]">
                      <div className="flex justify-between border-b-2 border-dashed border-[var(--ink-muted)] pb-1 mb-1 text-xs font-black uppercase text-[var(--ink-secondary)]">
                        <span>MODEL: DF-75</span>
                        <span>ENGINE: SINGLE-CYL</span>
                      </div>
                      <div className="text-[10px] font-bold text-[var(--ink)]">
                        ▶ 专治选餐困难综合征<br/>
                        ▶ 建议乘坐人数：2-4人
                      </div>
                    </div>

                    <div className="home-quip-wrap">
                      <p className="home-quip">{quip ?? "…"}</p>
                    </div>
                    <div className="home-zones">
                      <HomeZonePicker />
                    </div>
                  </header>
                </div>
              ) : null}

              {error ? (
                <div className="home-error" role="alert">
                  ⚠️ {error}
                </div>
              ) : null}

              {mode !== "home" ? (
                <Card
                  className="home-form-card"
                  title={mode === "create" ? "饭队长指挥台" : "乘客登车处"}
                  subtitle={mode === "create" ? "建房发链接，拉室友上车" : "输入暗号，无脑跟车"}
                >
                  <BackNav href="/" label="回首页" className="mb-4" />

                  <FieldLabel>你在寝室叫啥</FieldLabel>
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={8}
                    placeholder="张三 / 胖虎"
                    className="input-field mb-5"
                    autoComplete="nickname"
                  />

                  <FieldLabel>选个皮肤</FieldLabel>
                  <div className="mb-5">
                    <AvatarPicker value={avatar} onChange={setAvatar} />
                  </div>

                  {mode === "create" ? (
                    <>
                      <FieldLabel>拉几个人</FieldLabel>
                      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                        {([1, 2, 3, 4] as const).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              playSelect();
                              setMaxPlayers(n);
                            }}
                            className={`chip py-3 ${maxPlayers === n ? "chip-active" : ""}`}
                          >
                            {n === 1 ? "1 人试玩" : `${n} 人`}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <FieldLabel>接头暗号</FieldLabel>
                      <input
                        value={roomCode}
                        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                        maxLength={4}
                        placeholder="ABCD"
                        className="input-field input-code mb-6"
                        inputMode="text"
                        autoCapitalize="characters"
                      />
                    </>
                  )}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={mode === "create" ? handleCreate : handleJoin}
                    className="btn-primary w-full py-4 text-lg sm:text-xl disabled:opacity-50"
                  >
                    {loading ? "轰鸣中…" : mode === "create" ? "启动拖拉机" : "跳上拖拉机"}
                  </button>
                </Card>
              ) : null}
            </div>

            {mode === "home" ? (
              <div className="home-layout-side">
                <div className="home-stack">
                  <HomeFortuneCard />

                  <section className="home-play-panel" aria-label="开一局">
                    <div className="home-play-head">
                      <p className="home-play-badge">开一局</p>
                    </div>

                    <p className="home-play-lead">
                      建房发链接，室友各填口味，一起翻牌定一家店——不用在群里拉扯一整晚。
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        playSelect();
                        setMode("create");
                      }}
                      className="btn-primary home-cta-primary"
                    >
                      我要当饭队长
                    </button>

                    <div className="home-action-grid">
                      <button
                        type="button"
                        onClick={() => {
                          playSelect();
                          setMode("join");
                        }}
                        className="btn-secondary home-cta-secondary"
                      >
                        我来蹭饭了
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleSoloTry}
                        className="btn-secondary home-cta-secondary"
                      >
                        {loading ? "轰鸣中…" : "单人试玩"}
                      </button>
                    </div>

                    <Link href="/map" className="home-map-link">
                      逛逛店池 · 吃喝地图 →
                    </Link>
                  </section>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
