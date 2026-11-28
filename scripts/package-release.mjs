#!/usr/bin/env node
/**
 * 打包 standalone 产物，便于 scp 到 VPS
 * 先执行: node scripts/build-prod.mjs
 * 输出: deploy/eat.hyxhhh.site/release/standalone.tar.gz
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(root, "..");
const standaloneDir = path.join(appRoot, ".next", "standalone");
const releaseDir = path.join(appRoot, "..", "..", "deploy", "eat.hyxhhh.site", "release");

if (!fs.existsSync(path.join(standaloneDir, "server.js"))) {
  console.error("package-release: 未找到 .next/standalone，请先 node scripts/build-prod.mjs");
  process.exit(1);
}

fs.mkdirSync(releaseDir, { recursive: true });
const archive = path.join(releaseDir, "standalone.tar.gz");

const tar = spawnSync(
  "tar",
  ["-czf", archive, "-C", standaloneDir, "."],
  { stdio: "inherit", shell: true },
);

if (tar.status !== 0) {
  console.error("package-release: tar 失败（Windows 可用 WSL 或直接在 Linux 服务器上 build）");
  process.exit(tar.status ?? 1);
}

console.log(`package-release: ${archive}`);
console.log("上传到服务器后: tar -xzf standalone.tar.gz -C /opt/fanding-le");
