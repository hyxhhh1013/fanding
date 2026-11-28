/**
 * 客户端安全 — 店铺图片 URL 解析
 * 不依赖 Node.js fs/path，可在浏览器组件中使用
 */
import type { Shop } from "./types";

/** 获取店铺图片 URL：优先真实照片 → SVG 占位图 → 通用占位图 */
export function shopImageUrl(shop: Shop): string {
  if (shop.image_url) return shop.image_url;
  return `/images/shops/${shop.id}.svg`;
}

export const PLACEHOLDER_IMAGE = "/images/shops/placeholder.svg";
