"use client";

import { motion } from "framer-motion";
import type { ShopWithMap } from "@/lib/shop-locations";
import { getZoneRectsForShops } from "@/lib/shop-locations";
import { PRICE_LABEL } from "@/lib/shop-display";

/* ── 粗野主义配色 ── */
const ZONE_BG: Record<string, string> = {
  on_campus: "#FDF8F0",
  dongmen: "#FFFDF5",
  walk_far: "#F7F9F6",
};
const ZONE_BORDER: Record<string, string> = {
  on_campus: "#A3262A",
  dongmen: "#B45309",
  walk_far: "#3B7D5A",
};

const PRICE_COLOR: Record<string, string> = {
  low: "#3B7D5A",
  mid: "#A3262A",
  high: "#B45309",
};

export function CampusMap({
  shops,
  selectedId,
  highlightId,
  hotIds,
  onSelect,
}: {
  shops: ShopWithMap[];
  selectedId: string | null;
  highlightId: string | null;
  hotIds?: Set<string>;
  onSelect: (id: string) => void;
}) {
  const zones = getZoneRectsForShops(shops);

  return (
    <div className="map-frame overflow-hidden">
      <svg
        viewBox="0 0 1000 680"
        className="h-full w-full touch-none select-none"
        role="img"
        aria-label="湖南农业大学周边吃喝地图 — 94家真店"
      >
        {/* 底色 */}
        <rect x="0" y="0" width="1000" height="680" fill="#F4F0E6" />

        {/* 粗网格 */}
        <defs>
          <pattern id="gridBold" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#E5E0D8" strokeWidth="1.5" />
          </pattern>
          <pattern id="gridFine" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r="0.8" fill="#D5CFC5" />
          </pattern>
        </defs>
        <rect width="1000" height="680" fill="url(#gridFine)" />
        <rect width="1000" height="680" fill="url(#gridBold)" />

        {/* 区域底色 + 标签 */}
        {(Object.keys(zones) as (keyof typeof zones)[]).map((key) => {
          const z = zones[key];
          const badgeW = z.label.length * 14 + 18;
          // 东门/北门标签靠右上角，避免与「东侧·远走」左上角标签碰撞
          const badgeX =
            key === "dongmen" ? z.rect.x + z.rect.w - badgeW - 8 : z.rect.x + 8;
          return (
            <g key={key}>
              {/* 区域底色 */}
              <rect
                x={z.rect.x}
                y={z.rect.y}
                width={z.rect.w}
                height={z.rect.h}
                fill={ZONE_BG[key]}
                fillOpacity={0.55}
              />
              {/* 区域边界 — 虚线粗边框 */}
              <rect
                x={z.rect.x}
                y={z.rect.y}
                width={z.rect.w}
                height={z.rect.h}
                fill="none"
                stroke={ZONE_BORDER[key]}
                strokeWidth="4"
                strokeDasharray={key === "walk_far" ? "16 6" : "none"}
                opacity={0.5}
              />
              {/* 区域标签横幅 */}
              <rect
                x={badgeX}
                y={z.rect.y - 1}
                width={badgeW}
                height={26}
                fill={ZONE_BORDER[key]}
                stroke="#09090B"
                strokeWidth="2.5"
                rx="0"
              />
              <text
                x={badgeX + badgeW / 2}
                y={z.rect.y + 17}
                textAnchor="middle"
                fill="#FFCC00"
                fontSize="12"
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
              >
                {z.label}
              </text>
            </g>
          );
        })}

        {/* 主要道路 — 基于真实方位 */}
        <g stroke="#D5CFC5" strokeWidth="6" strokeLinecap="round" opacity="0.7">
          {/* 农大路 — 校园中轴南北向 */}
          <line x1="500" y1="10" x2="500" y2="660" />
          {/* 神农路 — 东西向横穿校园中部 */}
          <line x1="100" y1="380" x2="900" y2="380" />
          {/* 远大二路 — 北侧外围主干道 */}
          <line x1="10" y1="110" x2="990" y2="110" />
          {/* 红旗路 — 西侧 */}
          <line x1="340" y1="10" x2="340" y2="660" />
          {/* 长农路 — 北门外东西向 */}
          <line x1="350" y1="155" x2="900" y2="155" />
        </g>
        <g
          fill="#6B655C"
          stroke="#F4F0E6"
          strokeWidth="3.5"
          paintOrder="stroke"
          fontSize="12"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          <text x="510" y="366">农大路</text>
          <text x="114" y="372">神农路</text>
          <text x="860" y="102">远大二路</text>
          <text x="348" y="654">红旗路</text>
          <text x="745" y="149">长农路</text>
        </g>

        {/* 校内道路示意 */}
        <g stroke="#E5E0D8" strokeWidth="3" strokeLinecap="round" opacity="0.5">
          {/* 校园内部横向路 */}
          <line x1="160" y1="300" x2="480" y2="300" />
          <line x1="160" y1="450" x2="550" y2="450" />
          <line x1="200" y1="530" x2="450" y2="530" />
          {/* 校园内部纵向路 */}
          <line x1="280" y1="180" x2="280" y2="550" />
          <line x1="380" y1="200" x2="380" y2="500" />
        </g>

        {/* 农大校徽标记（放在点位下方，避免遮挡周边门店） */}
        <g transform="translate(305, 480)" opacity="0.92">
          <rect x="-30" y="-16" width="60" height="24" fill="#A3262A" stroke="#09090B" strokeWidth="2.5" rx="0" />
          <text y="1" textAnchor="middle" fill="#FFCC00" fontSize="11" fontWeight="900" fontFamily="system-ui, sans-serif">农 大</text>
        </g>

        {/* 店铺点位 */}
        {shops.map((shop) => {
          const active = shop.id === selectedId || shop.id === highlightId;
          const isTop10 = hotIds?.has(shop.id) ?? false;
          const color = PRICE_COLOR[shop.price_band] ?? "#09090B";
          const isPunishment = shop.is_punishment_fallback;
          return (
            <g
              key={shop.id}
              transform={`translate(${shop.map.x}, ${shop.map.y})`}
              className="cursor-pointer"
              onClick={() => onSelect(shop.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelect(shop.id);
              }}
            >
              {/* 选中脉冲 */}
              {active ? (
                <motion.circle
                  r="20"
                  fill="none"
                  stroke="#FFCC00"
                  strokeWidth="4"
                  initial={{ scale: 0.5, opacity: 0.9 }}
                  animate={{ scale: 1.6, opacity: 0 }}
                  transition={{ duration: 1.0, repeat: Infinity }}
                />
              ) : null}

              {/* 惩罚餐特殊标记 */}
              {isPunishment ? (
                <rect x="-10" y="-10" width="20" height="20" fill="#ECEFF1" stroke="#546E7A" strokeWidth="2" rx="0" />
              ) : null}

              {/* Top 10 金色光环 */}
              {isTop10 && !active ? (
                <circle r="11" fill="none" stroke="#FFCC00" strokeWidth="2" opacity="0.75" />
              ) : null}

              {/* 主圆点 */}
              <circle
                r={active ? 11 : isTop10 ? 8 : isPunishment ? 8 : 6}
                fill={isPunishment ? "#78909C" : color}
                stroke={isTop10 ? "#B45309" : "#09090B"}
                strokeWidth={active ? 3 : isTop10 ? 2.5 : 2}
              />

              {/* Top 10 小星标 */}
              {isTop10 ? (
                <text
                  x="0" y="-13"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="900"
                  fill="#B45309"
                  stroke="#FFCC00"
                  strokeWidth="1"
                  paintOrder="stroke"
                >
                  ★
                </text>
              ) : null}

              {/* 小十字准星（表示精确定位） */}
              {active ? (
                <>
                  <line x1="-16" y1="0" x2="-5" y2="0" stroke="#09090B" strokeWidth="2" />
                  <line x1="5" y1="0" x2="16" y2="0" stroke="#09090B" strokeWidth="2" />
                  <line x1="0" y1="-16" x2="0" y2="-5" stroke="#09090B" strokeWidth="2" />
                  <line x1="0" y1="5" x2="0" y2="16" stroke="#09090B" strokeWidth="2" />
                </>
              ) : null}
            </g>
          );
        })}

        {/* 选中店铺名标签（置顶渲染，避免被其他圆点遮挡，并做边界防裁切） */}
        {(() => {
          const activeShop = shops.find(
            (s) => s.id === selectedId || s.id === highlightId,
          );
          if (!activeShop) return null;
          const label =
            activeShop.name.length > 12
              ? `${activeShop.name.slice(0, 11)}…`
              : activeShop.name;
          const boxW = Math.max(label.length * 12 + 20, 84);
          const boxH = 24;
          const rawX = activeShop.map.x - boxW / 2;
          const clampedX = Math.max(10, Math.min(1000 - boxW - 10, rawX));
          const placeBelow = activeShop.map.y < 60;
          const boxY = placeBelow ? activeShop.map.y + 18 : activeShop.map.y - 42;
          return (
            <g pointerEvents="none">
              <rect
                x={clampedX}
                y={boxY}
                width={boxW}
                height={boxH}
                fill="#FFCC00"
                stroke="#09090B"
                strokeWidth="2.5"
                rx="0"
              />
              <text
                x={clampedX + boxW / 2}
                y={boxY + 16}
                textAnchor="middle"
                fill="#09090B"
                fontSize="11"
                fontWeight="900"
                fontFamily="system-ui, sans-serif"
              >
                {label}
              </text>
            </g>
          );
        })()}

        {/* 指北针 */}
        <g transform="translate(940, 620)">
          <rect x="-22" y="-22" width="44" height="44" fill="white" stroke="#09090B" strokeWidth="2.5" rx="0" />
          <polygon points="0,-14 -6,4 0,-2 6,4" fill="#A3262A" stroke="#09090B" strokeWidth="1.5" />
          <text y="21" textAnchor="middle" fill="#09090B" fontSize="9" fontWeight="900" fontFamily="system-ui, sans-serif">北</text>
        </g>
      </svg>

      {/* 图例 */}
      <div className="map-legend">
        <span>
          <i className="dot dot-low" /> {PRICE_LABEL.low}
        </span>
        <span>
          <i className="dot dot-mid" /> {PRICE_LABEL.mid}
        </span>
        <span>
          <i className="dot dot-high" /> {PRICE_LABEL.high}
        </span>
      </div>
    </div>
  );
}
