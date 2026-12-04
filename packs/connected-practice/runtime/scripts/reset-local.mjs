#!/usr/bin/env node
/**
 * Wipe local n8n user data under runtime/.n8n-data.
 * WARNING: this deletes local accounts in that folder.
 * Prefer npm run ensure-users instead of wiping.
 */
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRuntimeEnv } from "./load-env.mjs";
import { ADDED_OWNER, ORIGINAL_OWNER } from "./local-owner.mjs";

loadRuntimeEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const userFolder = join(root, ".n8n-data");
const force = process.argv.includes("--force");

if (!force) {
  console.error("Refusing to wipe .n8n-data without --force");
  console.error("This would remove local accounts in that folder.");
  console.error("Prefer: npm run ensure-users");
  console.error("Only if you truly want a blank local DB: npm run reset-local -- --force");
  process.exit(1);
}

if (!existsSync(userFolder)) {
  console.log("No .n8n-data folder — nothing to reset.");
} else {
  rmSync(userFolder, { recursive: true, force: true });
  console.log("Removed", userFolder);
}

console.log("");
console.log("Next:");
console.log("  1. npm run start");
console.log(
  `  2. First-run UI: create original owner ${ORIGINAL_OWNER.email || "(your admin email)"}`
);
console.log("  3. Fill runtime/.env from .env.example, then:");
console.log("     N8N_ORIGINAL_OWNER_PASSWORD=… npm run ensure-users");
console.log(
  `     (adds ${ADDED_OWNER.email || "N8N_ADDED_OWNER_EMAIL"} without replacing the original owner)`
);
