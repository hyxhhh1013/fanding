export type PriceBand = "low" | "mid" | "high";
export type DistanceTier = "on_campus" | "dongmen" | "walk_far";
export type SpicyLevel = 0 | 1 | 2;
export type BudgetPref = "low" | "mid" | "high";
export type SpicyPref = "0" | "1" | "2";
export type DistancePref = DistanceTier;
export type BlacklistTag = "noodles" | "fen" | "rice";
export type SecretWish = "hot" | "save" | "walk" | "luck" | null;

export type RoomStatus =
  | "WAITING"
  | "PREFERENCES"
  | "REVEAL_READY"
  | "RESULT_R1"
  | "RESULT_R2"
  | "FALLBACK"
  | "REACTIONS"
  | "CONFIRMED"
  | "CLOSED";

export type NudgeTemplate = "hurry" | "hungry" | "treat" | "lazy";

export interface RoomNudge {
  id: string;
  from_player_id: string;
  from_nickname: string;
  to_player_id: string;
  template: NudgeTemplate;
  message: string;
  created_at: string;
}

export interface RoomReaction {
  player_id: string;
  nickname: string;
  avatar: string;
  emoji: string;
  created_at: string;
}

export interface RoomLobbyBarrage {
  id: string;
  player_id: string;
  nickname: string;
  avatar: string;
  text: string;
  created_at: string;
}

export type RoleId = "captain" | "peacemaker" | "picky" | "dongmen" | "canteen";
export type Rarity = "N" | "R" | "SR";

export interface Shop {
  id: string;
  name: string;
  price_band: PriceBand;
  spicy_level: SpicyLevel;
  distance_tier: DistanceTier;
  tags: string[];
  walk_minutes: number;
  image_url: string | null;
  is_punishment_fallback: boolean;
  weight: number;
  note?: string;
  /** 爬取数据：真实经纬度（有则地图用真实坐标） */
  lat?: number;
  lng?: number;
  /** 爬取数据：地址、评分、人均等 */
  address?: string;
  rating?: number;
  avg_price?: number;
  opening_hours?: string;
}

export interface PreferenceInput {
  budget: BudgetPref;
  spicy: SpicyPref;
  distance: DistancePref;
  blacklist: BlacklistTag[];
  secret_wish?: SecretWish;
}

export interface Preference extends PreferenceInput {
  player_id: string;
  submitted_at: string;
}

export interface Player {
  id: string;
  room_id: string;
  nickname: string;
  avatar: string;
  role: RoleId;
  is_host: boolean;
  veto_used: boolean;
  confirmed: boolean;
  joined_at: string;
}

export interface RevealResult {
  shop: Shop;
  score: number;
  rarity: Rarity;
  top3: Shop[];
  reason: string;
  round: 1 | 2 | "fallback";
}

export interface Room {
  id: string;
  code: string;
  max_players: number;
  host_player_id: string;
  status: RoomStatus;
  round: 1 | 2;
  r1_shop_id: string | null;
  r2_shop_id: string | null;
  final_shop_id: string | null;
  last_reveal: RevealResult | null;
  reveal_tap_started_at: string | null;
  reveal_taps: Record<string, string>;
  reveal_perfect: boolean;
  nudges: RoomNudge[];
  lobby_barrages: RoomLobbyBarrage[];
  reaction_started_at: string | null;
  reactions: RoomReaction[];
  created_at: string;
  expires_at: string;
  players: Player[];
  preferences: Record<string, Preference>;
}

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatar: string;
  role: RoleId;
  is_host: boolean;
  veto_used: boolean;
  confirmed: boolean;
  preference_submitted: boolean;
}

export interface PublicRoom {
  code: string;
  max_players: number;
  status: RoomStatus;
  round: 1 | 2;
  host_player_id: string;
  player_count: number;
  submitted_count: number;
  fortune_percent: number;
  players: PublicPlayer[];
  last_reveal: RevealResult | null;
  final_shop_id: string | null;
  reveal_tap_started_at: string | null;
  reveal_tap_count: number;
  reveal_tap_player_ids: string[];
  reveal_tap_seconds_left: number;
  reveal_can_fire: boolean;
  reveal_perfect: boolean;
  nudges: RoomNudge[];
  lobby_barrages: RoomLobbyBarrage[];
  reaction_started_at: string | null;
  reactions: RoomReaction[];
  reaction_seconds_left: number;
}
