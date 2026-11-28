import type { BudgetPref, DistancePref, SpicyPref } from "./types";

export const APP_NAME = "饭定了";
export const TAGLINE = "四个人，一家店，今晚不用再问「吃什么」。";
export const APP_BADGE = "湖南农大 · 室友整的活";
export const UNOFFICIAL_NOTE = "非官方 · 丰泽红旗东门店池";

export const CAMPUS_ZONES = ["丰泽", "金岸", "红旗", "芷兰", "东湖", "东门"] as const;

export type CampusZone = (typeof CAMPUS_ZONES)[number];

export const ZONE_HINTS: Record<CampusZone, string> = {
  丰泽: "食堂扎堆，月底友好，酸菜鱼常客区",
  金岸: "宿舍楼下就能解决，懒人快乐老家",
  红旗: "小吃密集，解馋首选，别空腹来",
  芷兰: "离教学楼近，下课冲饭圣地",
  东湖: "小区周边，奶茶烧烤一条龙",
  东门: "出校改善伙食，四哥在召唤",
};

export const LOBBY_BARRAGE_CHIPS = [
  "饿死了救命",
  "随便吧快点",
  "别磨蹭了",
  "今晚吃好的",
  "我都可以",
  "再不开饭凉了",
  "吃什么吃什么",
  "饭运加载中",
] as const;

export const CAMPUS_QUIPS = [
  "寝室群必修：吃什么。选修：饭定了。",
  "各填口味 · 同步翻牌 · 今晚就这家。",
  "酸奶、芷兰、堕落街——都在算法里。",
  "闭店了算饭运不行，别骂室友。",
] as const;

export const SLOT_NAMES = [
  "农大酸奶",
  "芷兰食堂",
  "堕落街烤面筋",
  "红旗三大碗",
  "细刚粉面",
  "东门四哥",
  "丰泽酸菜鱼",
  "塔斯汀",
] as const;

export const FIELD_LABELS = ["1 号", "2 号", "3 号", "4 号"] as const;

/** 房间码可用字符（去掉易混淆的 0/O/1/I） */
export const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const LOBBY_EMPTY_HINT = "等人进房，把链接丢群里";
export const FORTUNE_LABEL = "交卷进度";

export const AVATARS = ["🍜", "🍚", "🌶️", "🥟", "🍗", "🥬"] as const;

export const ROLES = {
  captain: { label: "饭队长", quote: "挡杆我来拉…吗？" },
  peacemaker: { label: "和事佬", quote: "都可以啦～" },
  picky: { label: "挑剔怪", quote: "我很难养的。" },
  dongmen: { label: "东门人", quote: "出校可以，别太远。" },
  canteen: { label: "食堂钉子户", quote: "不出校是我最后的温柔。" },
} as const;

export const NON_HOST_ROLES = [
  "peacemaker",
  "picky",
  "dongmen",
  "canteen",
] as const;

export const BUDGET_OPTIONS = [
  { value: "low" as const, label: "≤15", desc: "月底求生" },
  { value: "mid" as const, label: "15–25", desc: "正常吃" },
  { value: "high" as const, label: "25+", desc: "改善伙食" },
];

export const SPICY_OPTIONS = [
  { value: "0" as const, label: "不辣", desc: "广东室友" },
  { value: "1" as const, label: "微辣", desc: "湖南入门" },
  { value: "2" as const, label: "越辣越好", desc: "袁姐那种" },
];

export const DISTANCE_OPTIONS = [
  { value: "on_campus" as const, label: "不出校", desc: "丰泽/红旗" },
  { value: "dongmen" as const, label: "东门", desc: "东湖小区" },
  { value: "walk_far" as const, label: "多走会儿", desc: "四哥远店" },
];

export const BLACKLIST_OPTIONS = [
  { value: "noodles" as const, label: "不要面" },
  { value: "fen" as const, label: "不要粉" },
  { value: "rice" as const, label: "不要饭" },
];

export const REACTION_DURATION_MS = 5000;
export const REACTION_EMOJIS = ["😋", "😐", "💢", "🤷"] as const;

export const NUDGE_TEMPLATES = [
  { value: "hurry" as const, label: "快交卷", message: "快交卷，饿死了" },
  { value: "hungry" as const, label: "别磨蹭", message: "别磨蹭，饭神等着呢" },
  { value: "lazy" as const, label: "饿死了", message: "我们都饿死了" },
  { value: "treat" as const, label: "请客吗", message: "今天你请客吗？" },
] as const;

export const SECRET_WISH_OPTIONS = [
  { value: "hot" as const, label: "想吃点热的", desc: "火锅/热辣加权" },
  { value: "save" as const, label: "今天省钱", desc: "低价店加权" },
  { value: "walk" as const, label: "愿意多走走", desc: "远店加权" },
  { value: "luck" as const, label: "听天由命", desc: "无加成" },
] as const;

export function nudgeMessage(template: (typeof NUDGE_TEMPLATES)[number]["value"]): string {
  return NUDGE_TEMPLATES.find((t) => t.value === template)?.message ?? "快交卷";
}

export const STORAGE_KEYS = {
  playerId: (code: string) => `fanding_player_${code}`,
  roomCode: "fanding_last_room",
  userId: "fanding_user_id",
  soundEnabled: "fanding_sound_on",
} as const;

export function pickCampusQuip(seed?: number): string {
  const i =
    seed !== undefined
      ? seed % CAMPUS_QUIPS.length
      : Math.floor(Math.random() * CAMPUS_QUIPS.length);
  return CAMPUS_QUIPS[i] ?? CAMPUS_QUIPS[0];
}

export type AlmanacInput = {
  budget?: BudgetPref;
  spicy?: SpicyPref;
  distance?: DistancePref;
  shopName?: string;
};

export function buildAlmanac(input: AlmanacInput = {}) {
  const hour = new Date().getHours();
  const isLate = hour >= 20 || hour < 5;
  const yi = isLate
    ? "组团夜袭东湖大排档"
    : input.distance === "on_campus"
      ? "丰泽三楼酸菜鱼"
      : "红旗市场解馋";
  const ji =
    input.budget === "low" ? "各自在寝室吃泡面" : "空肚子逛堕落街";
  const he =
    input.shopName ??
    (input.spicy === "2" ? "袁姐麻辣烫" : "农大酸奶一瓶");
  return { yi, ji, he };
}
