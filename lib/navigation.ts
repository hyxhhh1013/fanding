import { CAMPUS_CENTER } from "./shop-locations";
import type { Shop } from "./types";

export type NavCoords = { lat: number; lng: number };

export function resolveNavCoords(shop: Shop, coords?: NavCoords | null): NavCoords {
  if (shop.lat != null && shop.lng != null) {
    return { lat: shop.lat, lng: shop.lng };
  }
  if (coords) return coords;
  return CAMPUS_CENTER;
}

export function buildNavigationUrls(shop: Shop, coords?: NavCoords | null) {
  const point = resolveNavCoords(shop, coords);
  const name = shop.name;
  const label = encodeURIComponent(name);
  const keyword = encodeURIComponent(
    shop.address?.trim() || `${name} 湖南农业大学`,
  );

  return {
    amap: `https://uri.amap.com/marker?position=${point.lng},${point.lat}&name=${label}&src=fanding`,
    baidu: `https://api.map.baidu.com/marker?location=${point.lat},${point.lng}&title=${label}&content=${keyword}&output=html&src=fanding`,
    apple: `https://maps.apple.com/?ll=${point.lat},${point.lng}&q=${keyword}`,
  };
}
