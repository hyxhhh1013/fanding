import { STORAGE_KEYS } from "./constants";

/** 浏览器端持久匿名用户 ID（点评/出发/Hot 按用户隔离） */
export function getOrCreateUserId(): string {
  if (typeof window === "undefined") return "";
  const existing = localStorage.getItem(STORAGE_KEYS.userId);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEYS.userId, id);
  return id;
}

export function userIdHeaders(): Record<string, string> {
  const id = getOrCreateUserId();
  return id ? { "X-User-Id": id } : {};
}
