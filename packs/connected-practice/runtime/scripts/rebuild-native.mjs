#!/usr/bin/env node
/**
 * Rebuild isolated-vm against the active Node ABI.
 * Needed when npm install skipped scripts or used a different Node major.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));

let ivmDir;
try {
  ivmDir = dirname(require.resolve("isolated-vm/package.json"));
} catch {
  console.log("isolated-vm not installed yet — skip rebuild");
  process.exit(0);
}

const major = Number(process.versions.node.split(".")[0]);
if (major < 24) {
  console.error(
    `Node ${process.version} cannot satisfy n8n 2.50+ (needs >= 24). Rebuild after switching Node.`
  );
  process.exit(1);
}

const probe = spawnSync(process.execPath, ["-e", "require('isolated-vm')"], {
  cwd: root,
  encoding: "utf8",
});
if (probe.status === 0) {
  console.log(`isolated-vm already loads on Node ${process.versions.node}`);
  process.exit(0);
}

console.log(`Rebuilding isolated-vm for Node ${process.versions.node}…`);
const npxBin = existsSync(join(dirname(process.execPath), "npx"))
  ? join(dirname(process.execPath), "npx")
  : "npx";

const result = spawnSync(
  npxBin,
  [
    "--yes",
    "node-gyp@11",
    "rebuild",
    "--release",
    `--target=${process.versions.node}`,
    "--dist-url=https://nodejs.org/dist",
  ],
  { cwd: ivmDir, encoding: "utf8", stdio: "inherit", env: process.env }
);

if (result.status !== 0) {
  console.error("isolated-vm rebuild failed");
  process.exit(result.status || 1);
}

const check = spawnSync(
  process.execPath,
  ["-e", "require('isolated-vm'); console.log('ok')"],
  { cwd: root, encoding: "utf8" }
);
process.stdout.write(check.stdout || "");
process.stderr.write(check.stderr || "");
process.exit(check.status === 0 ? 0 : 1);
