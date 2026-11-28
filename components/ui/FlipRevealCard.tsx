"use client";

import { motion } from "framer-motion";
import type { Rarity, Shop } from "@/lib/types";
import { shopMascot } from "@/lib/mascots";
import { PLACEHOLDER_IMAGE, shopImageUrl } from "@/lib/shop-images";
import { useEffect, useState } from "react";

const RARITY_STYLE: Record<Rarity, { label: string; className: string }> = {
  N: { label: "N", className: "flip-rarity-n" },
  R: { label: "R", className: "flip-rarity-r" },
  SR: { label: "SR", className: "flip-rarity-sr" },
};

function SRParticles() {
  return (
    <div className="flip-particles" aria-hidden>
      {Array.from({ length: 6 }).map((_, i) => (
        <motion.div
          key={i}
          className="flip-particle"
          initial={{
            opacity: 0.8,
            x: `${30 + Math.random() * 40}%`,
            y: `${20 + Math.random() * 30}%`,
            scale: 0,
          }}
          animate={{
            opacity: [0.8, 0.6, 0],
            x: `${30 + Math.random() * 40 + (i % 2 === 0 ? 15 : -15)}%`,
            y: `${-10 - Math.random() * 25}%`,
            scale: [0, 1.5, 0],
          }}
          transition={{ duration: 1.2 + Math.random() * 0.6, ease: "easeOut", delay: i * 0.08 }}
        />
      ))}
    </div>
  );
}

export function FlipRevealCard({
  shop,
  score,
  rarity,
  reason,
  fallback,
}: {
  shop: Shop;
  score: number;
  rarity: Rarity;
  reason: string;
  fallback?: boolean;
}) {
  const style = RARITY_STYLE[rarity];
  const [imgFail, setImgFail] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const src = imgFail ? PLACEHOLDER_IMAGE : shopImageUrl(shop);

  useEffect(() => {
    const timer = window.setTimeout(() => setFlipped(true), 120);
    return () => window.clearTimeout(timer);
  }, [shop.id]);

  return (
    <div className="flip-reveal-scene">
      <motion.div
        initial={{ rotateY: 88, opacity: 0, scale: 0.92 }}
        animate={{ rotateY: flipped ? 0 : 88, opacity: flipped ? 1 : 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`flip-reveal-card ${fallback ? "flip-reveal-fallback" : ""} ${
          rarity === "SR" && !fallback ? "flip-reveal-sr" : ""
        }`}
      >
        {rarity === "SR" && !fallback ? <SRParticles /> : null}

        <div className="flip-reveal-media">
          {shop.image_url && !imgFail ? (
            <img
              src={src}
              alt={shop.name}
              onError={() => setImgFail(true)}
              className="flip-reveal-image"
            />
          ) : (
            <div className="flip-reveal-fallback-art">
              <span className="flip-reveal-mascot" aria-hidden>
                {shopMascot(shop)}
              </span>
              <span className="flip-reveal-walk-pill">
                步行约 {shop.walk_minutes} 分钟
              </span>
            </div>
          )}
          <span className={`flip-reveal-rarity ${style.className}`}>{style.label}</span>
          {fallback ? (
            <div className="flip-reveal-verdict">
              <span>饭神判决</span>
            </div>
          ) : null}
        </div>

        <div className="flip-reveal-body">
          <p className="flip-reveal-eyebrow">饭神翻牌</p>
          <h3 className="flip-reveal-title">{shop.name}</h3>
          <p className="flip-reveal-score">{score}% 匹配</p>
          <p className="flip-reveal-reason">{reason}</p>
          <p className="flip-reveal-meta">
            步行约 {shop.walk_minutes} 分钟
            {shop.price_band === "low"
              ? " · ≤¥15"
              : shop.price_band === "mid"
                ? " · ¥15-25"
                : " · ¥25+"}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
