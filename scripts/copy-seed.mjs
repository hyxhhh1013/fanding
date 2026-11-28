import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.join(root, "..");
const src = path.join(appRoot, "..", "..", "data", "shops.seed.json");
const destDir = path.join(appRoot, "data");
const dest = path.join(destDir, "shops.seed.json");

if (!fs.existsSync(src)) {
  if (fs.existsSync(dest)) {
    console.log("copy-seed: using existing apps/web/data/shops.seed.json");
    process.exit(0);
  }
  console.error("copy-seed: source not found:", src);
  process.exit(1);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log("copy-seed: copied shops.seed.json → apps/web/data/");
