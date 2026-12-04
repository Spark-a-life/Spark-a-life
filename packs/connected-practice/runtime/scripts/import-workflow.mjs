#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const workflow = join(root, "workflows/connected-practice.json");
const userFolder = join(root, ".n8n-data");

if (!existsSync(workflow)) {
  console.error("Missing workflow file:", workflow);
  process.exit(1);
}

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
};

const result = spawnSync(
  process.execPath,
  [n8nBin, "import:workflow", `--input=${workflow}`],
  { cwd: root, env, encoding: "utf8" }
);

process.stdout.write(result.stdout || "");
process.stderr.write(result.stderr || "");
if (result.status !== 0) {
  console.error("\nImport failed. If n8n requires first-run owner setup, open the UI once, then rerun.");
  process.exit(result.status || 1);
}
console.log("Imported Connected Practice workflow into local n8n user folder.");
