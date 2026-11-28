#!/usr/bin/env node
/**
 * 上线冒烟：主 API 链路
 * 用法: node scripts/smoke.mjs [BASE_URL]
 * 默认: http://localhost:3000
 */

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const API = `${BASE}/api/v1`;

let userId = crypto.randomUUID();

function ok(step, detail = "") {
  console.log(`OK  ${step}${detail ? ` — ${detail}` : ""}`);
}

function fail(step, err) {
  console.error(`FAIL ${step}:`, err);
  process.exit(1);
}

async function json(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": userId,
      ...(init.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `HTTP ${res.status}`);
  }
  return data;
}

async function main() {
  console.log(`Smoke test → ${BASE}\n`);

  // health
  const healthRes = await fetch(`${BASE}/api/health`);
  const health = await healthRes.json();
  if (!healthRes.ok || !health.ok) fail("GET /api/health", health);
  ok("GET /api/health", `rooms=${health.rooms}`);

  const created = await json("/rooms", {
    method: "POST",
    body: JSON.stringify({
      max_players: 2,
      nickname: "冒烟A",
      avatar: "🍜",
    }),
  });
  const code = created.code;
  const hostId = created.host_player_id;
  ok("POST /rooms", `code=${code}`);

  const joined = await json(`/rooms/${code}/join`, {
    method: "POST",
    body: JSON.stringify({ nickname: "冒烟B", avatar: "🍚" }),
  });
  const guestId = joined.player_id;
  ok("POST /join", `guest=${guestId.slice(0, 8)}…`);

  const prefs = {
    budget: "low",
    spicy: "1",
    distance: "on_campus",
    blacklist: [],
    secret_wish: null,
  };

  await json(`/rooms/${code}/preferences`, {
    method: "POST",
    body: JSON.stringify({ player_id: hostId, ...prefs }),
  });
  await json(`/rooms/${code}/preferences`, {
    method: "POST",
    body: JSON.stringify({ player_id: guestId, ...prefs }),
  });
  ok("POST /preferences ×2");

  await json(`/rooms/${code}/reveal-tap`, {
    method: "POST",
    body: JSON.stringify({ player_id: hostId }),
  });
  await json(`/rooms/${code}/reveal-tap`, {
    method: "POST",
    body: JSON.stringify({ player_id: guestId }),
  });
  ok("POST /reveal-tap ×2");

  const revealed = await json(`/rooms/${code}/reveal`, {
    method: "POST",
    body: JSON.stringify({ player_id: hostId }),
  });
  ok("POST /reveal", revealed.room?.last_reveal?.shop?.name ?? "");

  await json(`/rooms/${code}/confirm`, {
    method: "POST",
    body: JSON.stringify({ player_id: hostId }),
  });
  ok("POST /confirm");

  const copy = await fetch(`${API}/rooms/${code}/copy-text?player_id=${hostId}`);
  const copyData = await copy.json();
  if (!copy.ok || !copyData.text) fail("GET /copy-text", copyData);
  ok("GET /copy-text", `${copyData.text.length} chars`);

  const hot = await json("/shops/hot");
  if (!Array.isArray(hot.hot)) fail("GET /shops/hot", hot);
  ok("GET /shops/hot", `${hot.hot.length} entries`);

  console.log("\nAll smoke checks passed.");
}

main().catch((e) => fail("smoke", e.message ?? e));
