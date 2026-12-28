import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, "..");
const publicDir = path.resolve(mobileDir, "..", "public");
const wwwDir = path.join(mobileDir, "www");

if (!fs.existsSync(publicDir)) {
  throw new Error(`Missing public directory at ${publicDir}`);
}

fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });
fs.cpSync(publicDir, wwwDir, { recursive: true });

console.log(`Synced ${publicDir} -> ${wwwDir}`);
