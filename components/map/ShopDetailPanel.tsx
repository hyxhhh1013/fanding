"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DISTANCE_LABEL,
  PRICE_LABEL,
  SPICY_LABEL,
  shopSummary,
  shopTags,
} from "@/lib/shop-display";
import { PLACEHOLDER_IMAGE, shopImageUrl } from "@/lib/shop-images";
import { shopMascot } from "@/lib/mascots";
import type { ShopWithMap } from "@/lib/shop-locations";

export function ShopDetailPanel({
  shop,
  totalCount,
  onClose,
}: {
  shop: ShopWithMap | null;
  totalCount?: number;
  onClose: () => void;
}) {
  if (!shop) {
    return (
      <div className="map-detail map-detail-empty">
        <p className="text-sm font-bold text-[var(--ink-muted)]">
          点击地图上的点，或从列表选一家店
        </p>
        <p className="mt-2 text-xs text-[var(--ink-secondary)]">
          {totalCount ?? 93} 家农大周边真店 · 支持按预算/距离/口味筛选
        </p>
      </div>
    );
  }

  return <ShopDetailContent shop={shop} onClose={onClose} />;
}

function ShopDetailContent({
  shop,
  onClose,
}: {
  shop: ShopWithMap;
  onClose: () => void;
}) {
  const [imgSrc, setImgSrc] = useState(() => shopImageUrl(shop));
  const [imgFail, setImgFail] = useState(false);

  useEffect(() => {
    setImgSrc(shopImageUrl(shop));
    setImgFail(false);
  }, [shop.id]);

  return (
    <div className="map-detail">
      <button type="button" onClick={onClose} className="map-detail-close">
        ×
      </button>
      <div className="map-detail-image-wrap">
        {shop.image_url && !imgFail ? (
          <img
            src={imgSrc}
            alt={shop.name}
            className="map-detail-image"
            onError={() => {
              setImgFail(true);
              setImgSrc(PLACEHOLDER_IMAGE);
            }}
          />
        ) : (
          <div className="map-detail-mascot-wrap">
            <span className="text-5xl" aria-hidden>
              {shopMascot(shop)}
            </span>
            <span className="mt-2 border-2 border-[var(--ink)] bg-[var(--gold)] px-2 py-0.5 text-[11px] font-black text-[var(--ink)]">
              {PRICE_LABEL[shop.price_band]} · 步行 {shop.walk_minutes} 分钟
            </span>
          </div>
        )}
      </div>
      <h2 className="map-detail-title">{shop.name}</h2>
      <p className="map-detail-meta">{shopSummary(shop)}</p>
      {shop.map.subZone ? (
        <p className="mt-1 text-xs font-bold text-[var(--accent)]">
          {shop.map.zoneLabel} · {shop.map.subZone}
        </p>
      ) : (
        <p className="mt-1 text-xs font-bold text-[var(--accent)]">{shop.map.zoneLabel}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="map-tag">{DISTANCE_LABEL[shop.distance_tier]}</span>
        <span className="map-tag">{PRICE_LABEL[shop.price_band]}</span>
        <span className="map-tag">{SPICY_LABEL[shop.spicy_level]}</span>
        {shopTags(shop).map((t) => (
          <span key={t} className="map-tag map-tag-muted">
            {t}
          </span>
        ))}
      </div>

      {shop.address ? (
        <p className="mt-3 text-xs text-[var(--ink-secondary)]">📍 {shop.address}</p>
      ) : null}
      {shop.opening_hours ? (
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">🕐 {shop.opening_hours}</p>
      ) : null}

      {shop.note ? (
        <p className="mt-4 border-l-4 border-[var(--gold)] bg-[var(--surface-muted)] px-3 py-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {shop.note}
        </p>
      ) : null}

      <Link href="/" className="btn-primary mt-5 block w-full py-3 text-center text-sm">
        和室友用饭定了选这家 →
      </Link>
    </div>
  );
}
