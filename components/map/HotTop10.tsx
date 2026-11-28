"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useMemo, useState } from "react";
import type { ShopWithMap } from "@/lib/shop-locations";
import { getHotRank, rankBadge, type RankedShop } from "@/lib/hot-rank";
import {
  DISTANCE_LABEL,
  PRICE_LABEL,
  SPICY_LABEL,
  shopTags,
} from "@/lib/shop-display";

export function HotTop10({
  shops,
  activeId,
  onHover,
  onSelect,
}: {
  shops: ShopWithMap[];
  activeId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);

  const ranked = useMemo(() => getHotRank(shops, 10), [shops]);

  return (
    <div className="hot-panel">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="hot-header"
      >
        <span>🔥 饭神 Hot 10</span>
        <span className="text-xs">{expanded ? "收起" : "展开"}</span>
      </button>

      <AnimatePresence>
        {expanded ? (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="hot-list"
          >
            {ranked.map((item) => {
              const badge = rankBadge(item.rank);
              const active = item.shop.id === activeId;
              return (
                <li key={item.shop.id}>
                  <button
                    type="button"
                    onMouseEnter={() => onHover(item.shop.id)}
                    onMouseLeave={() => onHover(null)}
                    onClick={() => onSelect(item.shop.id)}
                    className={`hot-item ${active ? "hot-item-active" : ""}`}
                  >
                    {/* 排名徽章 */}
                    <span className="hot-rank-badge">
                      {item.rank <= 3 ? badge.emoji : `#${item.rank}`}
                    </span>

                    {/* 店铺信息 */}
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-bold">
                        {item.shop.name.length > 12
                          ? `${item.shop.name.slice(0, 11)}…`
                          : item.shop.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        {badge.label}
                        {item.shop.rating != null
                          ? ` · ⭐${item.shop.rating}`
                          : ""}
                        {item.shop.avg_price != null
                          ? ` · ¥${item.shop.avg_price}/人`
                          : ` · ${PRICE_LABEL[item.shop.price_band]}`}
                      </p>
                    </div>

                    {/* 热度条 */}
                    <div className="hot-bar shrink-0">
                      <div
                        className="hot-bar-fill"
                        style={{
                          width: `${Math.min(100, (item.hotScore / (ranked[0]?.hotScore ?? 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </motion.ol>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
