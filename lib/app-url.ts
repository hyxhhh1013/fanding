/** 生产演示域名 — 与 DNS / Nginx 一致 */
export const PRODUCTION_APP_URL = "https://eat.hyxhhh.site";

export function getPublicAppUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  if (process.env.NODE_ENV === "production") return PRODUCTION_APP_URL;
  return "http://localhost:3000";
}

export function buildRoomPath(code: string): string {
  return `/r/${code}`;
}

export function buildRoomJoinUrl(code: string, origin?: string): string {
  const base = (origin ?? getPublicAppUrl()).replace(/\/$/, "");
  return `${base}${buildRoomPath(code)}`;
}

/** 浏览器端：HTTPS 访问时用当前 origin，否则回退到配置的公网地址 */
export function resolveJoinOrigin(): string {
  if (typeof window === "undefined") return getPublicAppUrl();
  const { protocol, hostname, origin } = window.location;
  if (protocol === "https:") return origin;
  if (hostname === "localhost" || hostname === "127.0.0.1") return origin;
  return getPublicAppUrl();
}
