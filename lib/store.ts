import type {
  NudgeTemplate,
  Player,
  Preference,
  RevealResult,
  Room,
  RoleId,
} from "./types";
import { NON_HOST_ROLES, REACTION_EMOJIS, nudgeMessage } from "./constants";
import { canFinalizeReactions } from "./reactions";
import { generateRoomCode } from "./room-code";
import { revealToResult } from "./serialize";
import { arbitrate, arbitratePunishment } from "./arbitrate";
import { evaluateRevealTap, minTapRequired } from "./reveal-tap";

function randomId(): string {
  return crypto.randomUUID();
}

function randomRole(exclude?: RoleId): RoleId {
  const pool = NON_HOST_ROLES.filter((r) => r !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] ?? "peacemaker";
}

function twoHoursFromNow(): string {
  return new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
}

const MAX_ACTIVE_ROOMS = 2_000;

class GameStore {
  private roomsByCode = new Map<string, Room>();
  private roomsById = new Map<string, Room>();

  createRoom(input: {
    max_players: number;
    nickname: string;
    avatar: string;
  }): Room {
    if (![1, 2, 3, 4].includes(input.max_players)) {
      throw new Error("人数只能是 1、2、3 或 4");
    }
    if (!input.nickname.trim()) throw new Error("昵称不能为空");

    this.purgeExpired();
    if (this.roomsByCode.size >= MAX_ACTIVE_ROOMS) {
      throw new Error("当前活跃房间已满，请稍后再试");
    }

    let code = generateRoomCode();
    while (this.roomsByCode.has(code)) code = generateRoomCode();

    const roomId = randomId();
    const hostId = randomId();
    const host: Player = {
      id: hostId,
      room_id: roomId,
      nickname: input.nickname.trim().slice(0, 8),
      avatar: input.avatar,
      role: "captain",
      is_host: true,
      veto_used: false,
      confirmed: false,
      joined_at: new Date().toISOString(),
    };

    const room: Room = {
      id: roomId,
      code,
      max_players: input.max_players,
      host_player_id: hostId,
      status: input.max_players === 1 ? "PREFERENCES" : "WAITING",
      round: 1,
      r1_shop_id: null,
      r2_shop_id: null,
      final_shop_id: null,
      last_reveal: null,
      reveal_tap_started_at: null,
      reveal_taps: {},
      reveal_perfect: false,
      nudges: [],
      lobby_barrages: [],
      reaction_started_at: null,
      reactions: [],
      created_at: new Date().toISOString(),
      expires_at: twoHoursFromNow(),
      players: [host],
      preferences: {},
    };

    this.roomsByCode.set(code, room);
    this.roomsById.set(roomId, room);
    this.normalizeRoom(room);
    return room;
  }

  getRoomByCode(code: string): Room | undefined {
    this.purgeExpired();
    return this.roomsByCode.get(code.toUpperCase());
  }

  prepareRoom(room: Room): Room {
    this.normalizeRoom(room);
    this.maybeFinalizeReactions(room);
    this.maybeResetExpiredRevealTap(room);
    return room;
  }

  private normalizeRoom(room: Room): void {
    if (!room.nudges) room.nudges = [];
    if (!room.lobby_barrages) room.lobby_barrages = [];
    if (!room.reactions) room.reactions = [];
    if (!room.reveal_taps) room.reveal_taps = {};
    if (!room.preferences) room.preferences = {};
  }

  nudge(
    code: string,
    fromPlayerId: string,
    toPlayerId: string,
    template: NudgeTemplate,
  ): Room {
    const room = this.requireRoom(code);
    const from = this.requirePlayer(room, fromPlayerId);
    const to = this.requirePlayer(room, toPlayerId);
    if (!["WAITING", "PREFERENCES"].includes(room.status)) {
      throw new Error("当前阶段不能催办");
    }
    if (from.id === to.id) throw new Error("不能催自己");
    if (room.preferences[to.id]) throw new Error("对方已经交卷了");

    const recent = room.nudges.filter(
      (n) =>
        n.from_player_id === from.id &&
        n.to_player_id === to.id &&
        Date.now() - new Date(n.created_at).getTime() < 8000,
    );
    if (recent.length > 0) throw new Error("刚催过，稍等再戳");

    room.nudges.push({
      id: randomId(),
      from_player_id: from.id,
      from_nickname: from.nickname,
      to_player_id: to.id,
      template,
      message: nudgeMessage(template),
      created_at: new Date().toISOString(),
    });
    if (room.nudges.length > 30) {
      room.nudges = room.nudges.slice(-30);
    }
    return room;
  }

  postLobbyBarrage(code: string, playerId: string, text: string): Room {
    const room = this.requireRoom(code);
    const player = this.requirePlayer(room, playerId);
    if (!["WAITING", "PREFERENCES"].includes(room.status)) {
      throw new Error("当前阶段不能发弹幕");
    }

    const trimmed = text.trim().slice(0, 24);
    if (!trimmed) throw new Error("弹幕不能为空");

    const recent = room.lobby_barrages.filter(
      (b) => b.player_id === playerId && Date.now() - Date.parse(b.created_at) < 3000,
    );
    if (recent.length > 0) throw new Error("发太快了，歇会儿");

    room.lobby_barrages.push({
      id: randomId(),
      player_id: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      text: trimmed,
      created_at: new Date().toISOString(),
    });

    if (room.lobby_barrages.length > 40) {
      room.lobby_barrages = room.lobby_barrages.slice(-40);
    }
    return room;
  }

  postReaction(code: string, playerId: string, emoji: string): Room {
    const room = this.requireRoom(code);
    const player = this.requirePlayer(room, playerId);
    if (room.status !== "REACTIONS") throw new Error("还没到反应时间");
    if (!REACTION_EMOJIS.includes(emoji as (typeof REACTION_EMOJIS)[number])) {
      throw new Error("表情不对");
    }
    if (room.reactions.some((r) => r.player_id === playerId)) {
      return room;
    }

    room.reactions.push({
      player_id: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      emoji,
      created_at: new Date().toISOString(),
    });
    this.maybeFinalizeReactions(room);
    return room;
  }

  joinRoom(
    code: string,
    input: { nickname: string; avatar: string },
  ): { room: Room; player: Player } {
    const room = this.getRoomByCode(code);
    if (!room) throw new Error("房间不存在");
    if (room.status === "CLOSED" || room.status === "CONFIRMED") {
      throw new Error("房间已结束");
    }
    if (room.players.length >= room.max_players) {
      throw new Error("房间已满");
    }
    const nick = input.nickname.trim().slice(0, 8);
    if (!nick) throw new Error("昵称不能为空");
    if (room.players.some((p) => p.nickname === nick)) {
      throw new Error("昵称已被占用，换一个");
    }

    const player: Player = {
      id: randomId(),
      room_id: room.id,
      nickname: nick,
      avatar: input.avatar,
      role: randomRole(),
      is_host: false,
      veto_used: false,
      confirmed: false,
      joined_at: new Date().toISOString(),
    };
    room.players.push(player);

    if (room.players.length >= 2 && room.status === "WAITING") {
      room.status = "PREFERENCES";
    }
    return { room, player };
  }

  startEarly(code: string, hostPlayerId: string): Room {
    const room = this.requireRoom(code);
    this.requireHost(room, hostPlayerId);
    if (room.players.length < (room.max_players === 1 ? 1 : 2)) {
      throw new Error(room.max_players === 1 ? "房间还没准备好" : "至少 2 人才能开始");
    }
    if (room.status === "WAITING") room.status = "PREFERENCES";
    return room;
  }

  submitPreferences(
    code: string,
    playerId: string,
    pref: Omit<Preference, "player_id" | "submitted_at">,
  ): Room {
    const room = this.requireRoom(code);
    this.requirePlayer(room, playerId);
    if (!["PREFERENCES", "REVEAL_READY"].includes(room.status)) {
      if (room.status === "WAITING") throw new Error("等人到齐或先点开始");
      throw new Error("当前阶段不能交卷");
    }
    if (room.preferences[playerId]) throw new Error("已经交过卷了");

    room.preferences[playerId] = {
      ...pref,
      player_id: playerId,
      submitted_at: new Date().toISOString(),
    };

    const allSubmitted = room.players.every((p) => room.preferences[p.id]);
    if (allSubmitted) {
      room.status = "REVEAL_READY";
      this.resetRevealTaps(room);
    } else if (room.status === "WAITING") room.status = "PREFERENCES";

    return room;
  }

  revealTap(code: string, playerId: string): Room {
    const room = this.requireRoom(code);
    this.requirePlayer(room, playerId);
    if (room.status !== "REVEAL_READY") {
      throw new Error("还不能同步开饭");
    }
    if (room.reveal_taps[playerId]) {
      return room;
    }

    if (!room.reveal_tap_started_at) {
      room.reveal_tap_started_at = new Date().toISOString();
    }

    room.reveal_taps[playerId] = new Date().toISOString();

    const tapCount = Object.keys(room.reveal_taps).length;
    if (tapCount >= room.players.length) {
      room.reveal_perfect = true;
    }

    return room;
  }

  private resetRevealTaps(room: Room): void {
    room.reveal_tap_started_at = null;
    room.reveal_taps = {};
    room.reveal_perfect = false;
  }

  /** 同步窗口超时且人数不够时自动重置，避免组队永久卡住 */
  private maybeResetExpiredRevealTap(room: Room): void {
    if (room.status !== "REVEAL_READY" || room.max_players === 1) return;
    const startedAt = room.reveal_tap_started_at;
    if (!startedAt) return;

    const tapCount = Object.keys(room.reveal_taps).length;
    const evalResult = evaluateRevealTap({
      tapCount,
      playerCount: room.players.length,
      startedAt,
    });

    if (!evalResult.windowOpen && !evalResult.canReveal) {
      this.resetRevealTaps(room);
    }
  }

  private canFireReveal(room: Room): boolean {
    if (room.max_players === 1) return room.status === "REVEAL_READY";
    return evaluateRevealTap({
      tapCount: Object.keys(room.reveal_taps).length,
      playerCount: room.players.length,
      startedAt: room.reveal_tap_started_at,
    }).canReveal;
  }

  reveal(code: string, playerId: string): Room {
    const room = this.requireRoom(code);
    this.requirePlayer(room, playerId);
    if (room.status !== "REVEAL_READY") {
      throw new Error("还不能揭晓，等人交卷或先同步开饭");
    }
    if (!this.canFireReveal(room)) {
      const need = minTapRequired(room.players.length);
      throw new Error(`同步开饭人数不够，至少 ${need} 人在 5 秒内点击`);
    }
    const prefs = room.players.map((p) => {
      const pref = room.preferences[p.id];
      if (!pref) throw new Error("还有人没交卷");
      return pref;
    });

    const exclude = room.r1_shop_id ? [room.r1_shop_id] : [];
    let output = arbitrate(prefs, room.round, { excludeShopIds: exclude });

    if (output.top3.length === 0) {
      output = arbitratePunishment();
    }

    const result = revealToResult(output);
    room.last_reveal = result;

    if (output.round === "fallback") {
      room.status = "FALLBACK";
      room.final_shop_id = output.winner.id;
      this.resetRevealTaps(room);
      return room;
    }

    if (room.round === 1) {
      room.r1_shop_id = output.winner.id;
      room.status = "RESULT_R1";
    } else {
      room.r2_shop_id = output.winner.id;
      room.status = "RESULT_R2";
    }
    this.resetRevealTaps(room);
    return room;
  }

  veto(code: string, playerId: string): Room {
    const room = this.requireRoom(code);
    const player = this.requirePlayer(room, playerId);
    if (room.status !== "RESULT_R1") {
      throw new Error("当前不能否决");
    }
    if (player.veto_used) throw new Error("否决权已用完");
    player.veto_used = true;
    room.round = 2;
    room.status = "REVEAL_READY";
    room.last_reveal = null;
    this.resetRevealTaps(room);
    return room;
  }

  confirm(code: string, playerId: string): Room {
    const room = this.requireRoom(code);
    const player = this.requirePlayer(room, playerId);
    if (!["RESULT_R1", "RESULT_R2", "FALLBACK"].includes(room.status)) {
      throw new Error("还没有结果可确认");
    }
    player.confirmed = true;
    room.final_shop_id = room.last_reveal?.shop.id ?? room.final_shop_id;

    if (room.max_players === 1) {
      room.status = "CONFIRMED";
      room.reaction_started_at = null;
      room.reactions = [];
      return room;
    }

    room.status = "REACTIONS";
    room.reaction_started_at = new Date().toISOString();
    room.reactions = [];
    this.maybeFinalizeReactions(room);
    return room;
  }

  private maybeFinalizeReactions(room: Room): void {
    if (room.status !== "REACTIONS") return;
    if (
      canFinalizeReactions({
        startedAt: room.reaction_started_at,
        reactionCount: room.reactions.length,
        playerCount: room.players.length,
      })
    ) {
      room.status = "CONFIRMED";
    }
  }

  private requireRoom(code: string): Room {
    const room = this.getRoomByCode(code);
    if (!room) throw new Error("房间不存在");
    return room;
  }

  private requirePlayer(room: Room, playerId: string): Player {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new Error("玩家不在该房间");
    return player;
  }

  private requireHost(room: Room, playerId: string): void {
    if (room.host_player_id !== playerId) throw new Error("只有饭队长可以操作");
  }

  /** 清理过期房间，返回删除数量 */
  purgeExpired(): number {
    const now = Date.now();
    let removed = 0;
    for (const [code, room] of this.roomsByCode) {
      if (new Date(room.expires_at).getTime() <= now) {
        this.roomsByCode.delete(code);
        this.roomsById.delete(room.id);
        removed++;
      }
    }
    return removed;
  }

  getStats(): { rooms: number; players: number } {
    let players = 0;
    for (const room of this.roomsByCode.values()) {
      players += room.players.length;
    }
    return { rooms: this.roomsByCode.size, players };
  }
}

const STORE_REV = 2;

const globalForStore = globalThis as unknown as {
  gameStore?: GameStore;
  gameStoreRev?: number;
};

if (
  !globalForStore.gameStore ||
  globalForStore.gameStoreRev !== STORE_REV
) {
  globalForStore.gameStore = new GameStore();
  globalForStore.gameStoreRev = STORE_REV;
}

export const store = globalForStore.gameStore;
if (process.env.NODE_ENV !== "production") {
  globalForStore.gameStore = store;
}
