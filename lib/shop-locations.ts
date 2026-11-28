import type { DistanceTier, Shop } from "./types";

export const CAMPUS_CENTER = { lat: 28.18434, lng: 113.07837 };

interface Anchor {
  lat: number; lng: number;
  street: [number, number];
  label: string;
}

const ANCHORS: Record<string, { anchors: Anchor[]; keywords: string[] }> = {
  hongqi: {
    anchors: [
      { lat: 28.1865, lng: 113.0748, street: [0.0001, -0.0003], label: "红旗路南段" },
      { lat: 28.1870, lng: 113.0742, street: [0.0001, -0.00025], label: "红旗路中段" },
      { lat: 28.1875, lng: 113.0737, street: [0.0001, -0.00025], label: "红旗路北段" },
    ],
    keywords: ["红旗", "涛涛生煎", "花小小", "来福蛙", "绝味桥头", "月亮馍",
      "壹条傲腿", "恰壹锅", "王嗲", "杨家泡菜", "金麦香", "85℃", "正新鸡排",
      "脆皮年糕", "章鱼小丸子", "鸡柳大人", "武冈米粉", "宋记过桥", "五谷渔粉",
      "面根哥", "她锅花雕", "乡村锅巴", "坛坛香", "妈妈菜馆", "黄焖鸡米饭"],
  },
  fengze: {
    anchors: [
      { lat: 28.1855, lng: 113.0753, street: [0.0002, 0.0001], label: "丰泽食堂" },
      { lat: 28.1858, lng: 113.0758, street: [0.0002, 0.0002], label: "丰泽周边" },
    ],
    keywords: ["丰泽", "塔斯汀", "乐堡派", "黄焖鸡酸菜鱼", "煲仔饭盖码",
      "简餐厅", "啵啵鱼", "椒情", "汁饱饱"],
  },
  jinAn: {
    anchors: [
      { lat: 28.1875, lng: 113.0768, street: [0.0002, 0.0002], label: "金岸食堂" },
      { lat: 28.1880, lng: 113.0772, street: [0.0002, 0.0002], label: "金岸周边" },
    ],
    keywords: ["金岸", "隆江猪脚", "港式烧腊", "烤盘饭", "自助餐", "淮南牛肉",
      "深井烧腊", "荷叶饭", "清真", "大盘鸡", "兰州拉面", "水果捞", "麻辣烫烤肉饭"],
  },
  zhilan: {
    anchors: [
      { lat: 28.1806, lng: 113.0795, street: [0.0003, -0.0001], label: "芷兰食堂" },
      { lat: 28.1812, lng: 113.0792, street: [0.0002, 0.0001], label: "芷兰三食堂" },
    ],
    keywords: ["芷兰", "渔粉", "打菜窗口"],
  },
  donghuCanteen: {
    anchors: [
      { lat: 28.1883, lng: 113.0805, street: [0.0002, 0.0003], label: "东湖食堂" },
    ],
    keywords: ["东湖食堂"],
  },
  donghuVillage: {
    anchors: [
      { lat: 28.1899, lng: 113.0778, street: [-0.00002, 0.00035], label: "长农路南·西" },
      { lat: 28.1900, lng: 113.0790, street: [-0.00001, 0.0003],  label: "长农路中" },
      { lat: 28.1901, lng: 113.0802, street: [0.00001, 0.0003],   label: "长农路东" },
      { lat: 28.1907, lng: 113.0783, street: [-0.00002, 0.0003],  label: "长农路北侧" },
    ],
    keywords: ["东湖小区", "东湖家菜", "东家食堂", "谢师傅", "乐口福", "常德津市",
      "攸县米粉", "老上海馄饨", "老东北饺子", "福鼎肉片", "好粥全", "兰州拉面",
      "品香源", "益阳麻辣烫", "库堡螺蛳", "柳州螺蛳粉", "木桶饭", "曼曼香",
      "重庆面馆", "吴氏重庆", "鸡公煲", "小黎子", "丑小鸭", "孟祥飞", "杭州小笼",
      "猪脑壳", "甜酒小丸子", "正宗东北饺子馆"],
  },
  kejiao: {
    anchors: [
      { lat: 28.1902, lng: 113.0798, street: [0.0002, -0.0003], label: "科教新村" },
    ],
    keywords: ["科教", "唐兵兵", "农大好椰", "北京片皮"],
  },
  binhe: {
    anchors: [
      { lat: 28.1868, lng: 113.0828, street: [0.0002, 0.0002], label: "滨河小区南" },
      { lat: 28.1875, lng: 113.0832, street: [0.0002, 0.0002], label: "滨河小区北" },
    ],
    keywords: ["细刚", "袁姐", "滨河", "滨湖", "子弟小学"],
  },
  shengji: {
    anchors: [
      { lat: 28.1890, lng: 113.0845, street: [-0.00002, 0.00035], label: "创业街西" },
      { lat: 28.1893, lng: 113.0865, street: [0.00002, 0.0003],   label: "创业街东" },
      { lat: 28.1895, lng: 113.0885, street: [0.00003, 0.00025],  label: "生机校园" },
    ],
    keywords: ["生机", "生物机电", "香满居", "姚胖子", "小鸭霸王", "桂林米粉",
      "大嘴巴", "四毛烧烤", "创业街"],
  },
  xinrun: {
    anchors: [{ lat: 28.1900, lng: 113.0850, street: [0.0003, 0.0003], label: "新润市场" }],
    keywords: ["新润", "刘一手"],
  },
  yuanfar: {
    anchors: [
      { lat: 28.1918, lng: 113.0775, street: [0.00001, 0.0004],  label: "远大二路西" },
      { lat: 28.1920, lng: 113.0790, street: [-0.00001, 0.00035], label: "远大二路中" },
      { lat: 28.1922, lng: 113.0805, street: [0.00002, 0.0003],  label: "远大二路东" },
    ],
    keywords: ["壹双好手", "食在有鱼", "樟树里", "七号湘", "常德老饭店",
      "邵阳土菜", "旺记烤肉", "牛禧烤场", "四哥餐馆"],
  },
  stray: {
    anchors: [
      { lat: 28.1885, lng: 113.0855, street: [0.0002, 0.0004], label: "校外东" },
      { lat: 28.1890, lng: 113.0830, street: [0.0002, 0.0005], label: "北门外" },
    ],
    keywords: ["东北锅包肉", "岳阳三毛", "小李子炸炸", "食时鲜"],
  },
};

/* ── 匹配 ── */

interface Assign { anchor: Anchor; index: number; total: number; }
const assignCache = new Map<string, Assign>();

function match(shop: Shop): { zoneKey: string; score: number } | undefined {
  const text = (shop.name + (shop.note ?? "")).toLowerCase();
  let best: { zoneKey: string; score: number } | undefined;
  for (const [key, zone] of Object.entries(ANCHORS)) {
    let s = 0;
    for (const kw of zone.keywords) if (text.includes(kw)) s += kw.length;
    if (s > 0 && (!best || s > best.score)) best = { zoneKey: key, score: s };
  }
  return best;
}

function hi(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function assignAnchor(shop: Shop): Assign | undefined {
  if (shop.lat != null && shop.lng != null) return undefined;
  const m = match(shop);
  if (!m) return undefined;
  const zone = ANCHORS[m.zoneKey];
  const zi = hi(shop.id) % zone.anchors.length;
  const anchor = zone.anchors[zi];
  const prefix = `${m.zoneKey}-${zi}`;
  let cnt = 0;
  for (const [k] of assignCache) if (k.startsWith(prefix)) cnt++;
  const a: Assign = { anchor, index: cnt, total: Math.max(cnt + 1, 6) };
  assignCache.set(`${prefix}-${shop.id}`, a);
  return a;
}

/* ── 坐标解算 ── */

function resolveLatLng(shop: Shop): { lat: number; lng: number } {
  if (shop.lat != null && shop.lng != null) return { lat: shop.lat, lng: shop.lng };
  const a = assignAnchor(shop);
  if (a) {
    const { anchor, index, total } = a;
    const step = (index - (total - 1) / 2) * 3;
    const side = index % 2 === 0 ? 1 : -1;
    return {
      lat: anchor.lat + anchor.street[0] * step + (-anchor.street[1] * side * 1.5),
      lng: anchor.lng + anchor.street[1] * step + (anchor.street[0] * side * 1.5),
    };
  }
  const f: Record<string, { lat: number; lng: number }> = {
    on_campus: { lat: 28.1860, lng: 113.0780 },
    dongmen: { lat: 28.1902, lng: 113.0810 },
    walk_far: { lat: 28.1910, lng: 113.0830 },
  };
  const fb = f[shop.distance_tier] ?? { lat: 28.1860, lng: 113.0780 };
  const h = hi(shop.id);
  return { lat: fb.lat + (h % 2000) / 500000, lng: fb.lng + ((h * 7) % 3000) / 500000 };
}

/* ── SVG 投影：按全店经纬度范围自适应，避免北侧被 clamp 成一条线 ── */

const SVG_SIZE = { width: 1000, height: 680, pad: 44 };

interface GeoBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

function computeGeoBounds(points: { lat: number; lng: number }[]): GeoBounds {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const latSpan = Math.max(...lats) - Math.min(...lats);
  const lngSpan = Math.max(...lngs) - Math.min(...lngs);
  const padLat = Math.max(latSpan * 0.1, 0.0008);
  const padLng = Math.max(lngSpan * 0.1, 0.001);
  return {
    minLat: Math.min(...lats) - padLat,
    maxLat: Math.max(...lats) + padLat,
    minLng: Math.min(...lngs) - padLng,
    maxLng: Math.max(...lngs) + padLng,
  };
}

function project(
  lat: number,
  lng: number,
  bounds: GeoBounds,
): { x: number; y: number } {
  const innerW = SVG_SIZE.width - SVG_SIZE.pad * 2;
  const innerH = SVG_SIZE.height - SVG_SIZE.pad * 2;
  const lngSpan = bounds.maxLng - bounds.minLng || 0.001;
  const latSpan = bounds.maxLat - bounds.minLat || 0.001;

  const x = SVG_SIZE.pad + ((lng - bounds.minLng) / lngSpan) * innerW;
  // 北在上：纬度越高 y 越小
  const y = SVG_SIZE.pad + ((bounds.maxLat - lat) / latSpan) * innerH;

  return { x: Math.round(x), y: Math.round(y) };
}

/* ── 导出 ── */

export type MapZoneId = "on_campus" | "dongmen" | "walk_far";

export interface MapPosition {
  x: number; y: number; zone: MapZoneId; zoneLabel: string; subZone?: string; lat: number; lng: number;
}

const ZONE_META: Record<MapZoneId, { label: string; rect: { x: number; y: number; w: number; h: number } }> = {
  on_campus: { label: "校内", rect: { x: 48, y: 160, w: 560, h: 420 } },
  dongmen: { label: "北门·东湖", rect: { x: 440, y: 24, w: 500, h: 155 } },
  walk_far: { label: "东侧·远走", rect: { x: 660, y: 24, w: 300, h: 640 } },
};

export function getZoneRects() {
  return ZONE_META;
}

/** 根据已投影的店铺点位动态计算区域框，与 marker 对齐 */
export function getZoneRectsForShops(shops: ShopWithMap[]) {
  const rects = { ...ZONE_META };
  for (const key of Object.keys(ZONE_META) as MapZoneId[]) {
    const inZone = shops.filter((s) => s.map.zone === key);
    if (inZone.length === 0) continue;
    const xs = inZone.map((s) => s.map.x);
    const ys = inZone.map((s) => s.map.y);
    const pad = 28;
    rects[key] = {
      ...rects[key],
      rect: {
        x: Math.min(...xs) - pad,
        y: Math.min(...ys) - pad,
        w: Math.max(...xs) - Math.min(...xs) + pad * 2,
        h: Math.max(...ys) - Math.min(...ys) + pad * 2,
      },
    };
  }
  return rects;
}

export type ShopWithMap = Shop & { map: MapPosition };

export function enrichShopsForMap(shops: Shop[]): ShopWithMap[] {
  assignCache.clear();
  const pool = shops.filter((s) => !s.is_punishment_fallback);
  const resolved = pool.map((shop) => ({
    shop,
    ...resolveLatLng(shop),
  }));
  const bounds = computeGeoBounds(resolved);

  return resolved.map(({ shop, lat, lng }) => {
    const { x, y } = project(lat, lng, bounds);
    return {
      ...shop,
      lat,
      lng,
      map: {
        x,
        y,
        zone: shop.distance_tier as MapZoneId,
        zoneLabel: ZONE_META[shop.distance_tier as MapZoneId].label,
        lat,
        lng,
      },
    };
  });
}
