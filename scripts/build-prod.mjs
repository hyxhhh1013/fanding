#!/usr/bin/env node
/**
 * 生产构建：注入 NEXT_PUBLIC_APP_URL（微信分享 / OG 元数据）
 * 用法: node scripts/build-prod.mjs
 * 覆盖: NEXT_PUBLIC_APP_URL=https://custom.example node scripts/build-prod.mjs
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
  "https://eat.hyxhhh.site";

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(root, "..");

console.log(`build-prod: NEXT_PUBLIC_APP_URL=${appUrl}`);

const result = spawnSync("npm", ["run", "build"], {
  cwd: appRoot,
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_APP_URL: appUrl },
  shell: true,
});

process.exit(result.status ?? 1);
