import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { UgcStore } from "./ugc-store";

const VALID_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("UgcStore", () => {
  it("rejects SVG data URLs to prevent stored XSS", () => {
    const store = new UgcStore(null);
    const svg = "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+";
    expect(() =>
      store.addPhoto({ user_id: "u1", shop_id: "s1", data_url: svg }),
    ).toThrow(/仅支持/);
  });

  it("accepts valid raster base64 images and enforces max size", () => {
    const store = new UgcStore(null);
    const saved = store.addPhoto({
      user_id: "u1",
      shop_id: "s1",
      data_url: VALID_PNG,
    });
    expect(saved.data_url).toBe(VALID_PNG);

    const huge = `data:image/jpeg;base64,${"A".repeat(290_000)}`;
    expect(() =>
      store.addPhoto({ user_id: "u1", shop_id: "s1", data_url: huge }),
    ).toThrow(/图片太大/);
  });

  it("persists and reloads reviews/visits/photos from disk", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fanding-ugc-"));
    const file = path.join(tmpDir, "ugc.json");
    try {
      const first = new UgcStore(file);
      first.recordVisit("u1", "s1");
      first.addReview({ user_id: "u1", shop_id: "s1", rating: 5, text: "好吃" });
      first.addPhoto({ user_id: "u1", shop_id: "s1", data_url: VALID_PNG });
      first.flushToDisk();

      const reloaded = new UgcStore(file);
      const ugc = reloaded.getShopUgc("u1", "s1");
      expect(ugc.visit_count).toBe(1);
      expect(ugc.reviews).toHaveLength(1);
      expect(ugc.reviews[0]?.text).toBe("好吃");
      expect(ugc.photos).toHaveLength(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
