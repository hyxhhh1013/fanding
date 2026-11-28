import type { PublicRoom, RevealResult, Shop } from "./types";
import type { RevealInsight } from "./llm/types";
import type { DailyFortune, FortuneMood } from "./llm/fortune-types";
import { userIdHeaders } from "./user-id";

const BASE = "/api/v1";
const REQUEST_TIMEOUT_MS = 12_000;

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...userIdHeaders(),
        ...init?.headers,
      },
    });
    const text = await res.text();
    let data: { error?: string } & Partial<T>;
    try {
      data = JSON.parse(text) as typeof data;
    } catch {
      const hint =
        text.trimStart().startsWith("<!")
          ? "接口返回了网页而不是数据，请确认已用 npm run dev 启动服务"
          : "服务器响应不是有效 JSON";
      throw new Error(res.ok ? hint : `${hint}（${res.status}）`);
    }
    if (!res.ok) throw new Error(data.error ?? "请求失败");
    return data as T;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      throw new Error("请求超时，请刷新重试");
    }
    throw e;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchRoom(code: string): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}`);
  return data.room;
}

export async function createRoom(input: {
  max_players: number;
  nickname: string;
  avatar: string;
}): Promise<{
  code: string;
  host_player_id: string;
  room: PublicRoom;
}> {
  return request("/rooms", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function joinRoom(
  code: string,
  input: { nickname: string; avatar: string },
): Promise<{ player_id: string; room: PublicRoom }> {
  return request(`/rooms/${code}/join`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function startRoom(
  code: string,
  playerId: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/start`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId }),
  });
  return data.room;
}

export async function submitPreferences(
  code: string,
  playerId: string,
  prefs: {
    budget: string;
    spicy: string;
    distance: string;
    blacklist: string[];
    secret_wish?: string | null;
  },
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(
    `/rooms/${code}/preferences`,
    {
      method: "POST",
      body: JSON.stringify({ player_id: playerId, ...prefs }),
    },
  );
  return data.room;
}

export async function revealRoom(
  code: string,
  playerId: string,
): Promise<{ room: PublicRoom; reveal: RevealResult }> {
  return request(`/rooms/${code}/reveal`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId }),
  });
}

export async function revealTapRoom(
  code: string,
  playerId: string,
): Promise<{
  room: PublicRoom;
  ready: boolean;
  perfect: boolean;
}> {
  return request(`/rooms/${code}/reveal-tap`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId }),
  });
}

export async function vetoRoom(
  code: string,
  playerId: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/veto`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId }),
  });
  return data.room;
}

export async function confirmRoom(
  code: string,
  playerId: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/confirm`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId }),
  });
  return data.room;
}

export async function nudgePlayer(
  code: string,
  playerId: string,
  toPlayerId: string,
  template: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/nudge`, {
    method: "POST",
    body: JSON.stringify({
      player_id: playerId,
      to_player_id: toPlayerId,
      template,
    }),
  });
  return data.room;
}

export async function postReaction(
  code: string,
  playerId: string,
  emoji: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/reaction`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId, emoji }),
  });
  return data.room;
}

export async function postLobbyBarrage(
  code: string,
  playerId: string,
  text: string,
): Promise<PublicRoom> {
  const data = await request<{ room: PublicRoom }>(`/rooms/${code}/barrage`, {
    method: "POST",
    body: JSON.stringify({ player_id: playerId, text }),
  });
  return data.room;
}

export async function fetchCopyText(code: string): Promise<string> {
  const data = await request<{ text: string }>(`/rooms/${code}/copy-text`);
  return data.text;
}

export async function fetchRevealInsight(code: string): Promise<RevealInsight> {
  const data = await request<{ insight: RevealInsight }>(`/rooms/${code}/insight`);
  return data.insight;
}

export async function fetchDailyFortune(
  mood: FortuneMood = "luck",
  options?: { refresh?: boolean },
): Promise<{ fortune: DailyFortune; llm?: { enabled: boolean; configured: boolean } }> {
  const refresh = options?.refresh ? "&refresh=1" : "";
  return request<{ fortune: DailyFortune; llm?: { enabled: boolean; configured: boolean } }>(
    `/fortune/today?mood=${encodeURIComponent(mood)}${refresh}`,
  );
}

export async function fetchShops(): Promise<Shop[]> {
  const data = await request<{ shops: Shop[]; count: number }>("/shops");
  return data.shops;
}

export interface HotShopSummary {
  rank: number;
  shop_id: string;
  name: string;
  score: number;
  visit_count: number;
  review_count: number;
  photo_count: number;
  avg_rating: number;
  scraped_rating: number | null;
  user_review_count: number;
  visited_by_me: boolean;
  walk_minutes: number;
  price_band: string;
  distance_tier: string;
}

export async function fetchHotShops(): Promise<HotShopSummary[]> {
  const data = await request<{ hot: HotShopSummary[] }>("/shops/hot");
  return data.hot;
}

export async function fetchShopUgc(shopId: string): Promise<{
  visit_count: number;
  reviews: Array<{ id: string; rating: number; text: string; created_at: string }>;
  photos: Array<{ id: string; data_url: string; created_at: string }>;
}> {
  return request(`/shops/${shopId}/review`);
}

export async function submitShopReview(
  shopId: string,
  input: { player_id?: string | null; rating: number; text?: string },
): Promise<void> {
  await request(`/shops/${shopId}/review`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function uploadShopPhoto(
  shopId: string,
  input: { player_id?: string | null; data_url: string },
): Promise<void> {
  await request(`/shops/${shopId}/photos`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
