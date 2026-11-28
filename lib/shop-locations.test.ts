import { describe, expect, it } from "vitest";
import { enrichShopsForMap } from "./shop-locations";
import { loadShops } from "./shops";

describe("enrichShopsForMap", () => {
  it("spreads northern shops vertically instead of collapsing to one line", () => {
    const enriched = enrichShopsForMap(loadShops());
    const north = enriched.filter(
      (s) => s.distance_tier === "dongmen" || s.distance_tier === "walk_far",
    );
    expect(north.length).toBeGreaterThan(10);

    const ys = north.map((s) => s.map.y);
    const uniqueY = new Set(ys);
    expect(uniqueY.size).toBeGreaterThan(8);

    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    expect(maxY - minY).toBeGreaterThan(40);
  });

  it("keeps all markers inside the SVG canvas", () => {
    const enriched = enrichShopsForMap(loadShops());
    for (const shop of enriched) {
      expect(shop.map.x).toBeGreaterThanOrEqual(20);
      expect(shop.map.x).toBeLessThanOrEqual(980);
      expect(shop.map.y).toBeGreaterThanOrEqual(20);
      expect(shop.map.y).toBeLessThanOrEqual(660);
    }
  });
});
