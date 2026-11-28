"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CampusMap } from "@/components/map/CampusMap";
import { HotTop10Panel } from "@/components/map/HotTop10Panel";
import { ShopDetailPanel } from "@/components/map/ShopDetailPanel";
import { APP_NAME } from "@/lib/constants";
import { fetchShops } from "@/lib/client";
import {
  DISTANCE_LABEL,
  PRICE_LABEL,
  shopSummary,
} from "@/lib/shop-display";
import { enrichShopsForMap, type ShopWithMap } from "@/lib/shop-locations";
import { getHotRank } from "@/lib/hot-rank";
import type { DistanceTier, PriceBand } from "@/lib/types";

type ViewMode = "map" | "list";

export function MapExplorer() {
  const searchParams = useSearchParams();
  const [shops, setShops] = useState<ShopWithMap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [priceFilter, setPriceFilter] = useState<PriceBand | "all">("all");
  const [distanceFilter, setDistanceFilter] = useState<DistanceTier | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [view, setView] = useState<ViewMode>("map");
  const [pickFlash, setPickFlash] = useState("");

  useEffect(() => {
    const zone = searchParams.get("zone")?.trim();
    if (zone) setSearch(zone);
  }, [searchParams]);

  useEffect(() => {
    fetchShops()
      .then((raw) => {
        const enriched = enrichShopsForMap(raw);
        setShops(enriched);
        // 桌面端默认自动选中榜一，消除右侧详情面板大块空白
        if (typeof window !== "undefined" && window.innerWidth >= 1024 && enriched.length > 0) {
          const top1 = getHotRank(enriched, 1)[0];
          if (top1) setSelectedId((prev) => prev ?? top1.shop.id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "加载失败"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      if (priceFilter !== "all" && s.price_band !== priceFilter) return false;
      if (distanceFilter !== "all" && s.distance_tier !== distanceFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.note?.toLowerCase().includes(q) ?? false) ||
        (s.address?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [shops, search, priceFilter, distanceFilter]);

  const selected = filtered.find((s) => s.id === selectedId) ?? null;

  // 计算 Top 10 ID 集合（用于地图标记 ★）
  const hotIds = useMemo(() => {
    const top10 = getHotRank(shops, 10);
    return new Set(top10.map((r) => r.shop.id));
  }, [shops]);

  function handleRandomPick() {
    if (filtered.length === 0) return;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    setSelectedId(pick.id);
    setHighlightId(pick.id);
    setPickFlash(`饭神指向：${pick.name}`);
    setView("map");
    window.setTimeout(() => setHighlightId(null), 2400);
  }

  function handleHotSelect(shopId: string) {
    const inPool = shops.find((s) => s.id === shopId);
    if (!inPool) return;
    setSelectedId(shopId);
    setHighlightId(shopId);
    setView("map");
    window.setTimeout(() => setHighlightId(null), 2400);
  }

  return (
    <div className="map-page">
      <header className="map-top">
        <div className="map-top-row">
          <Link href="/" className="map-back">
            ← 回首页
          </Link>
          <div className="map-top-brand">
            <h1 className="map-title">{APP_NAME} · 吃喝地图</h1>
            <p className="map-subtitle">
              {loading
                ? "加载店池…"
                : `${filtered.length} / ${shops.length} 家可见 · 点击地图探索`}
            </p>
          </div>
          <div className="map-top-actions">
            <button
              type="button"
              className="btn-secondary map-top-btn"
              onClick={() => setView(view === "map" ? "list" : "map")}
            >
              {view === "map" ? "列表" : "地图"}
            </button>
            <button
              type="button"
              className="btn-primary map-top-btn"
              disabled={filtered.length === 0}
              onClick={handleRandomPick}
            >
              饭神探店
            </button>
          </div>
        </div>

        <div className="map-top-filters">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜店名、备注、地址…"
            className="input-field map-search"
          />
          <select
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value as PriceBand | "all")}
            className="map-select"
          >
            <option value="all">全部价位</option>
            <option value="low">{PRICE_LABEL.low}</option>
            <option value="mid">{PRICE_LABEL.mid}</option>
            <option value="high">{PRICE_LABEL.high}</option>
          </select>
          <select
            value={distanceFilter}
            onChange={(e) => setDistanceFilter(e.target.value as DistanceTier | "all")}
            className="map-select"
          >
            <option value="all">全部距离</option>
            <option value="on_campus">{DISTANCE_LABEL.on_campus}</option>
            <option value="dongmen">{DISTANCE_LABEL.dongmen}</option>
            <option value="walk_far">{DISTANCE_LABEL.walk_far}</option>
          </select>
        </div>
      </header>

      {pickFlash ? (
        <div className="map-flash" role="status">
          {pickFlash}
        </div>
      ) : null}

      {error ? (
        <div className="map-error">{error}</div>
      ) : null}

      <div className="map-layout">
        <div className={`map-main ${view === "list" ? "map-main-list" : ""}`}>
          {view === "map" ? (
            <CampusMap
              shops={filtered}
              selectedId={selectedId}
              highlightId={highlightId}
              hotIds={hotIds}
              onSelect={setSelectedId}
            />
          ) : (
            <div className="map-list">
              {filtered.map((shop) => (
                <button
                  key={shop.id}
                  type="button"
                  onClick={() => setSelectedId(shop.id)}
                  className={`map-list-item ${selectedId === shop.id ? "map-list-item-active" : ""}`}
                >
                  <p className="font-bold text-left">{shop.name}</p>
                  <p className="mt-1 text-left text-xs text-[var(--ink-muted)]">
                    {shopSummary(shop)}
                  </p>
                </button>
              ))}
              {filtered.length === 0 && !loading ? (
                <p className="p-6 text-center text-sm text-[var(--ink-muted)]">没有匹配的店</p>
              ) : null}
            </div>
          )}
        </div>

        <aside className="map-sidebar-stack">
          <HotTop10Panel selectedShopId={selectedId} onSelectShop={handleHotSelect} />
          <div className="map-sidebar">
            <ShopDetailPanel
              shop={selected}
              totalCount={shops.length || undefined}
              onClose={() => setSelectedId(null)}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
