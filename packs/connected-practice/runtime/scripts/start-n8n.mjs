#!/usr/bin/env node
/**
 * Start a local n8n instance with an isolated user folder for Connected Practice.
 * This activates the real n8n editor/executions stack on loopback only.
 *
 * n8n 2.50+ requires Node >= 24. If the active `node` is older, we prefer an
 * nvm-installed Node 24 binary when present.
 *
 * Does not overwrite an existing owner unless N8N_INSTANCE_OWNER_MANAGED_BY_ENV=true
 * is set explicitly (blank-DB bootstrap only).
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRuntimeEnv } from "./load-env.mjs";
import { ADDED_OWNER, ORIGINAL_OWNER, ownerEnvBlock } from "./local-owner.mjs";

loadRuntimeEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const userFolder = join(root, ".n8n-data");
mkdirSync(userFolder, { recursive: true });

function preferNodeBinary() {
  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 24) return process.execPath;
  const nvmVersions = join(homedir(), ".nvm", "versions", "node");
  if (existsSync(nvmVersions)) {
    const candidates = readdirSync(nvmVersions)
      .filter((name) => /^v(2[4-9]|[3-9])/.test(name))
      .sort()
      .reverse();
    for (const ver of candidates) {
      const bin = join(nvmVersions, ver, "bin", "node");
      if (existsSync(bin)) return bin;
    }
  }
  console.error(
    `n8n requires Node >= 24 (current ${process.version}). Install Node 24+ or: nvm install 24`
  );
  process.exit(1);
}

const nodeBin = preferNodeBinary();
const nodeVersion = spawnSync(nodeBin, ["-p", "process.versions.node"], {
  encoding: "utf8",
}).stdout.trim();

const require = createRequire(join(root, "package.json"));
let n8nBin;
try {
  const pkgDir = dirname(require.resolve("n8n/package.json"));
  n8nBin = join(pkgDir, "bin", "n8n");
  if (!existsSync(n8nBin)) n8nBin = join(root, "node_modules", ".bin", "n8n");
} catch {
  console.error("n8n is not installed. Run: npm install");
  process.exit(1);
}

const env = {
  ...process.env,
  N8N_USER_FOLDER: userFolder,
  N8N_HOST: "127.0.0.1",
  N8N_PORT: process.env.N8N_PORT || "5678",
  N8N_PROTOCOL: "http",
  N8N_SECURE_COOKIE: "false",
  N8N_DIAGNOSTICS_ENABLED: "false",
  N8N_PERSONALIZATION_ENABLED: "false",
  N8N_VERSION_NOTIFICATIONS_ENABLED: "false",
  N8N_TEMPLATES_ENABLED: "false",
  EXECUTIONS_DATA_SAVE_ON_SUCCESS: "all",
  EXECUTIONS_DATA_SAVE_ON_ERROR: "all",
  N8N_HIRING_BANNER_ENABLED: "false",
  ...ownerEnvBlock(),
};

console.log("Starting local n8n for Connected Practice");
console.log(`  Node:        ${nodeBin} (${nodeVersion})`);
console.log(`  UI:          http://127.0.0.1:${env.N8N_PORT}`);
console.log(
  `  Original:    ${ORIGINAL_OWNER.email || "(set N8N_ORIGINAL_OWNER_EMAIL in runtime/.env)"}`
);
console.log(
  `  Added:       ${ADDED_OWNER.email || "(set N8N_ADDED_OWNER_EMAIL in runtime/.env)"}`
);
console.log(`  User folder: ${userFolder}`);
console.log("  Import:      npm run import-workflow");
console.log("  Users:       npm run ensure-users   (after filling runtime/.env)");
console.log("  Login help:  npm run login-help");
console.log("  Boundary:    teaching runtime only — no estate side effects");
console.log("  Privacy:     do not commit runtime/.env (emails/passwords stay local)");
if (process.env.N8N_INSTANCE_OWNER_MANAGED_BY_ENV === "true") {
  console.log(
    "  WARNING:     N8N_INSTANCE_OWNER_MANAGED_BY_ENV=true will overwrite the owner shell — blank DB only."
  );
}
console.log("");

const child = spawn(nodeBin, [n8nBin, "start"], {
  cwd: root,
  env,
  stdio: "inherit",
});

child.on("exit", (code) => process.exit(code ?? 1));
