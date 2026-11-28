import fs from "node:fs";
import path from "node:path";

export interface ShopReview {
  id: string;
  shop_id: string;
  user_id: string;
  player_id: string | null;
  rating: number;
  text: string;
  created_at: string;
}

export interface ShopPhoto {
  id: string;
  shop_id: string;
  user_id: string;
  player_id: string | null;
  data_url: string;
  created_at: string;
}

interface ShopUgc {
  visit_count: number;
  reviews: ShopReview[];
  photos: ShopPhoto[];
}

const MAX_UGC_USERS = 500;
const MAX_REVIEWS_PER_SHOP = 40;
const MAX_PHOTOS_PER_SHOP = 24;
const MAX_PHOTO_CHARS = 280_000;

/** 仅允许安全位图格式，拒绝 image/svg+xml 防止存储型 XSS */
const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function randomId(): string {
  return crypto.randomUUID();
}

function persistenceEnabled(): boolean {
  return process.env.NODE_ENV !== "test" && !process.env.VITEST;
}

function runtimeDataPath(): string {
  return path.join(process.cwd(), "data", ".ugc-runtime.json");
}

interface PersistedPayload {
  version: 1;
  users: Record<string, Record<string, ShopUgc>>;
}

export class UgcStore {
  /** userId → shopId → ugc (Map maintains insertion order for LRU eviction) */
  private byUser = new Map<string, Map<string, ShopUgc>>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private persistPath: string | null;

  constructor(persistPath?: string | null) {
    this.persistPath =
      persistPath !== undefined
        ? persistPath
        : persistenceEnabled()
          ? runtimeDataPath()
          : null;
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.persistPath) return;
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = fs.readFileSync(this.persistPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<PersistedPayload>;
      if (parsed?.version !== 1 || !parsed.users || typeof parsed.users !== "object") {
        return;
      }
      const entries = Object.entries(parsed.users).slice(-MAX_UGC_USERS);
      for (const [userId, shopsObj] of entries) {
        if (!shopsObj || typeof shopsObj !== "object") continue;
        const shopMap = new Map<string, ShopUgc>();
        for (const [shopId, ugc] of Object.entries(shopsObj)) {
          if (!ugc || typeof ugc !== "object") continue;
          const safePhotos = Array.isArray(ugc.photos)
            ? ugc.photos
                .filter((p) => typeof p?.data_url === "string" && SAFE_IMAGE_DATA_URL_RE.test(p.data_url))
                .slice(0, MAX_PHOTOS_PER_SHOP)
            : [];
          const safeReviews = Array.isArray(ugc.reviews)
            ? ugc.reviews.slice(0, MAX_REVIEWS_PER_SHOP)
            : [];
          shopMap.set(shopId, {
            visit_count: Number.isFinite(ugc.visit_count) ? Math.max(0, Math.floor(ugc.visit_count)) : 0,
            reviews: safeReviews,
            photos: safePhotos,
          });
        }
        this.byUser.set(userId, shopMap);
      }
    } catch {
      // Corrupt or unreadable runtime cache should never block startup
    }
  }

  private schedulePersist(): void {
    if (!this.persistPath) return;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.flushToDisk();
    }, 500);
    if (typeof this.saveTimer.unref === "function") {
      this.saveTimer.unref();
    }
  }

  flushToDisk(): void {
    if (!this.persistPath) return;
    try {
      const users: Record<string, Record<string, ShopUgc>> = {};
      for (const [userId, shopMap] of this.byUser) {
        const shopsObj: Record<string, ShopUgc> = {};
        for (const [shopId, ugc] of shopMap) {
          shopsObj[shopId] = ugc;
        }
        users[userId] = shopsObj;
      }
      const payload: PersistedPayload = { version: 1, users };
      fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
      const tmp = `${this.persistPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(payload), "utf8");
      fs.renameSync(tmp, this.persistPath);
    } catch {
      // Non-fatal: keep serving from memory even if disk write fails
    }
  }

  private userBucket(userId: string, createIfMissing = true): Map<string, ShopUgc> {
    let shops = this.byUser.get(userId);
    if (shops) {
      // Touch LRU position
      this.byUser.delete(userId);
      this.byUser.set(userId, shops);
      return shops;
    }
    if (!createIfMissing) {
      return new Map();
    }
    while (this.byUser.size >= MAX_UGC_USERS) {
      const oldestUser = this.byUser.keys().next().value;
      if (oldestUser === undefined) break;
      this.byUser.delete(oldestUser);
    }
    shops = new Map();
    this.byUser.set(userId, shops);
    return shops;
  }

  private bucket(userId: string, shopId: string): ShopUgc {
    const shops = this.userBucket(userId, true);
    let entry = shops.get(shopId);
    if (!entry) {
      entry = { visit_count: 0, reviews: [], photos: [] };
      shops.set(shopId, entry);
    }
    return entry;
  }

  recordVisit(userId: string, shopId: string): ShopUgc {
    const entry = this.bucket(userId, shopId);
    entry.visit_count += 1;
    this.schedulePersist();
    return entry;
  }

  addReview(input: {
    user_id: string;
    shop_id: string;
    player_id?: string | null;
    rating: number;
    text?: string;
  }): ShopReview {
    const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
    const text = (input.text ?? "").trim().slice(0, 120);
    const review: ShopReview = {
      id: randomId(),
      shop_id: input.shop_id,
      user_id: input.user_id,
      player_id: input.player_id ?? null,
      rating,
      text,
      created_at: new Date().toISOString(),
    };
    const entry = this.bucket(input.user_id, input.shop_id);
    entry.reviews.unshift(review);
    if (entry.reviews.length > MAX_REVIEWS_PER_SHOP) {
      entry.reviews.length = MAX_REVIEWS_PER_SHOP;
    }
    this.schedulePersist();
    return review;
  }

  addPhoto(input: {
    user_id: string;
    shop_id: string;
    player_id?: string | null;
    data_url: string;
  }): ShopPhoto {
    const dataUrl = input.data_url.trim();
    if (!SAFE_IMAGE_DATA_URL_RE.test(dataUrl)) {
      throw new Error("仅支持 JPG、PNG 或 WebP 格式图片");
    }
    if (dataUrl.length > MAX_PHOTO_CHARS) {
      throw new Error("图片太大，请换一张或压缩后再传");
    }
    const photo: ShopPhoto = {
      id: randomId(),
      shop_id: input.shop_id,
      user_id: input.user_id,
      player_id: input.player_id ?? null,
      data_url: dataUrl,
      created_at: new Date().toISOString(),
    };
    const entry = this.bucket(input.user_id, input.shop_id);
    entry.photos.unshift(photo);
    if (entry.photos.length > MAX_PHOTOS_PER_SHOP) {
      entry.photos.length = MAX_PHOTOS_PER_SHOP;
    }
    this.schedulePersist();
    return photo;
  }

  getShopUgc(userId: string, shopId: string): ShopUgc {
    const existing = this.byUser.get(userId)?.get(shopId);
    if (existing) return existing;
    return { visit_count: 0, reviews: [], photos: [] };
  }

  snapshot(userId: string): Map<string, ShopUgc> {
    return this.userBucket(userId, false);
  }

  getUserCount(): number {
    return this.byUser.size;
  }

  /** 全站按店铺聚合：出发次数、点评、实拍（用于 Hot 总榜） */
  aggregateGlobalByShop(): Map<
    string,
    {
      visit_count: number;
      review_count: number;
      photo_count: number;
      avg_user_rating: number | null;
    }
  > {
    const acc = new Map<
      string,
      { visits: number; ratings: number[]; photos: number }
    >();

    for (const shopMap of this.byUser.values()) {
      for (const [shopId, ugc] of shopMap) {
        let row = acc.get(shopId);
        if (!row) {
          row = { visits: 0, ratings: [], photos: 0 };
          acc.set(shopId, row);
        }
        row.visits += ugc.visit_count;
        row.photos += ugc.photos.length;
        for (const review of ugc.reviews) {
          row.ratings.push(review.rating);
        }
      }
    }

    const result = new Map<
      string,
      {
        visit_count: number;
        review_count: number;
        photo_count: number;
        avg_user_rating: number | null;
      }
    >();

    for (const [shopId, row] of acc) {
      const avg =
        row.ratings.length > 0
          ? Math.round(
              (row.ratings.reduce((a, b) => a + b, 0) / row.ratings.length) *
                10,
            ) / 10
          : null;
      result.set(shopId, {
        visit_count: row.visits,
        review_count: row.ratings.length,
        photo_count: row.photos,
        avg_user_rating: avg,
      });
    }

    return result;
  }

  /** 该用户有出发/点评/实拍记录的店铺 */
  getUserActiveShopIds(userId: string): Set<string> {
    const ids = new Set<string>();
    for (const [shopId, ugc] of this.userBucket(userId, false)) {
      if (
        ugc.visit_count > 0 ||
        ugc.reviews.length > 0 ||
        ugc.photos.length > 0
      ) {
        ids.add(shopId);
      }
    }
    return ids;
  }
}

const UGC_STORE_REV = 3;

const globalForUgc = globalThis as unknown as {
  ugcStore?: UgcStore;
  ugcStoreRev?: number;
};

if (!globalForUgc.ugcStore || globalForUgc.ugcStoreRev !== UGC_STORE_REV) {
  globalForUgc.ugcStore = new UgcStore();
  globalForUgc.ugcStoreRev = UGC_STORE_REV;
}

export const ugcStore = globalForUgc.ugcStore;
