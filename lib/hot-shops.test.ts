import { describe, expect, it } from "vitest";
import { computeHotShops } from "./hot-shops";
import { ugcStore } from "./ugc-store";

const USER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const USER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("computeHotShops", () => {
  it("returns global top 10 from seed baseline without UGC", () => {
    const hot = computeHotShops(10);
    expect(hot).toHaveLength(10);
    expect(hot[0]?.rank).toBe(1);
    expect(hot[0]?.avg_rating).toBeGreaterThan(0);
  });

  it("boosts shops with aggregated user reviews on the global list", () => {
    ugcStore.recordVisit(USER_A, "shop_c003");
    ugcStore.addReview({
      user_id: USER_A,
      shop_id: "shop_c003",
      rating: 5,
      text: "酸菜鱼顶",
    });

    const hot = computeHotShops(10);
    expect(hot[0]?.shop.id).toBe("shop_c003");
    expect(hot[0]?.user_review_count).toBeGreaterThan(0);
    expect(hot[0]?.visit_count).toBeGreaterThan(0);
  });

  it("aggregates UGC from all users, not per-user isolation", () => {
    ugcStore.recordVisit(USER_B, "shop_c005");
    ugcStore.addReview({
      user_id: USER_B,
      shop_id: "shop_c005",
      rating: 5,
      text: "猪脚饭绝了",
    });

    const hotForA = computeHotShops(10, USER_A);
    const entry = hotForA.find((h) => h.shop.id === "shop_c005");

    expect(entry).toBeDefined();
    expect(entry?.user_review_count).toBeGreaterThan(0);
    expect(entry?.visited_by_me).toBe(false);
  });

  it("marks visited_by_me for the viewing user only", () => {
    ugcStore.recordVisit(USER_A, "shop_c003");

    const hotA = computeHotShops(10, USER_A);
    const hotB = computeHotShops(10, USER_B);

    const aEntry = hotA.find((h) => h.shop.id === "shop_c003");
    const bEntry = hotB.find((h) => h.shop.id === "shop_c003");

    expect(aEntry?.visited_by_me).toBe(true);
    expect(bEntry?.visited_by_me).toBe(false);
  });
});

describe("ugcStore write isolation", () => {
  it("keeps personal snapshots separate between users", () => {
    ugcStore.addReview({
      user_id: USER_B,
      shop_id: "shop_c020",
      rating: 4,
      text: "仅 B 可见",
    });

    const snapA = ugcStore.snapshot(USER_A);
    const snapB = ugcStore.snapshot(USER_B);

    expect(snapA.get("shop_c020")?.reviews.length ?? 0).toBe(0);
    expect(snapB.get("shop_c020")?.reviews.length).toBeGreaterThan(0);
  });
});
