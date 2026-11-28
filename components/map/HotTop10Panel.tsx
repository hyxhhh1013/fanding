"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchHotShops, type HotShopSummary } from "@/lib/client";

export function HotTop10Panel({
  selectedShopId,
  onSelectShop,
}: {
  selectedShopId: string | null;
  onSelectShop: (shopId: string) => void;
}) {
  const [hot, setHot] = useState<HotShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setHot(await fetchHotShops());
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section id="hot" className="map-hot-panel">
      <div className="map-hot-header">
        <div>
          <h2 className="map-hot-title">Hot 总榜</h2>
          <p className="map-hot-sub">
            综合平台收录与用户点评、出发、实拍 · 全站排行
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="map-hot-refresh text-xs font-bold"
        >
          刷新
        </button>
      </div>

      {loading ? (
        <p className="map-hot-empty">加载中…</p>
      ) : error ? (
        <p className="map-hot-error">{error}</p>
      ) : (
        <ol className="map-hot-list">
          {hot.map((entry) => (
            <li key={entry.shop_id}>
              <button
                type="button"
                onClick={() => onSelectShop(entry.shop_id)}
                className={`map-hot-item ${
                  selectedShopId === entry.shop_id ? "map-hot-item-active" : ""
                }`}
              >
                <span className="map-hot-rank">{entry.rank}</span>
                <span className="map-hot-name">
                  {entry.name}
                  {entry.visited_by_me ? (
                    <span className="map-hot-you"> · 我去过</span>
                  ) : null}
                </span>
                <span className="map-hot-meta">
                  {entry.avg_rating > 0 ? `${entry.avg_rating}分 · ` : ""}
                  {entry.user_review_count > 0
                    ? `${entry.user_review_count}条点评 · `
                    : entry.scraped_rating != null
                      ? "平台收录 · "
                      : ""}
                  {entry.visit_count > 0 ? `${entry.visit_count}次出发 · ` : ""}
                  热度 {entry.score}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
