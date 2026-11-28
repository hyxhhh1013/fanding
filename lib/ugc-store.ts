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

const MAX_REVIEWS_PER_SHOP = 40;
const MAX_PHOTOS_PER_SHOP = 24;
const MAX_PHOTO_CHARS = 280_000;

function randomId(): string {
  return crypto.randomUUID();
}

class UgcStore {
  /** userId → shopId → ugc */
  private byUser = new Map<string, Map<string, ShopUgc>>();

  private userBucket(userId: string): Map<string, ShopUgc> {
    let shops = this.byUser.get(userId);
    if (!shops) {
      shops = new Map();
      this.byUser.set(userId, shops);
    }
    return shops;
  }

  private bucket(userId: string, shopId: string): ShopUgc {
    const shops = this.userBucket(userId);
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
    return review;
  }

  addPhoto(input: {
    user_id: string;
    shop_id: string;
    player_id?: string | null;
    data_url: string;
  }): ShopPhoto {
    if (!input.data_url.startsWith("data:image/")) {
      throw new Error("请上传图片文件");
    }
    if (input.data_url.length > MAX_PHOTO_CHARS) {
      throw new Error("图片太大，请换一张或压缩后再传");
    }
    const photo: ShopPhoto = {
      id: randomId(),
      shop_id: input.shop_id,
      user_id: input.user_id,
      player_id: input.player_id ?? null,
      data_url: input.data_url,
      created_at: new Date().toISOString(),
    };
    const entry = this.bucket(input.user_id, input.shop_id);
    entry.photos.unshift(photo);
    if (entry.photos.length > MAX_PHOTOS_PER_SHOP) {
      entry.photos.length = MAX_PHOTOS_PER_SHOP;
    }
    return photo;
  }

  getShopUgc(userId: string, shopId: string): ShopUgc {
    return this.bucket(userId, shopId);
  }

  snapshot(userId: string): Map<string, ShopUgc> {
    return this.userBucket(userId);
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
    for (const [shopId, ugc] of this.userBucket(userId)) {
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

const UGC_STORE_REV = 2;

const globalForUgc = globalThis as unknown as {
  ugcStore?: UgcStore;
  ugcStoreRev?: number;
};

if (!globalForUgc.ugcStore || globalForUgc.ugcStoreRev !== UGC_STORE_REV) {
  globalForUgc.ugcStore = new UgcStore();
  globalForUgc.ugcStoreRev = UGC_STORE_REV;
}

export const ugcStore = globalForUgc.ugcStore;
