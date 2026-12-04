#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));

const report = {
  node: process.version,
  nodeMajor: Number(process.versions.node.split(".")[0]),
  runtimeRoot: root,
  n8nInstalled: false,
  n8nVersion: null,
  isolatedVmOk: false,
  userFolder: join(root, ".n8n-data"),
  notes: [],
};

if (report.nodeMajor < 24) {
  report.notes.push(
    `n8n 2.50+ needs Node >= 24 (current ${process.version}). Prefer: nvm install 24 && nvm use 24`
  );
}

try {
  const pkg = require("n8n/package.json");
  report.n8nInstalled = true;
  report.n8nVersion = pkg.version;
} catch {
  report.notes.push("n8n not installed yet — run: npm install");
}

const ivm = spawnSync(process.execPath, ["-e", "require('isolated-vm')"], {
  cwd: root,
  encoding: "utf8",
});
report.isolatedVmOk = ivm.status === 0;
if (!report.isolatedVmOk) {
  report.notes.push(
    "isolated-vm failed to load — run: npm run rebuild-native (with the same Node that will start n8n)"
  );
}

if (!existsSync(join(root, "workflows/connected-practice.json"))) {
  report.notes.push("Missing workflows/connected-practice.json");
}

report.notes.push(
  "REA (morluto/rea) is reverse-engineering tooling — not used as the workflow runtime."
);
report.notes.push(
  "Full editor: npm run start  →  http://127.0.0.1:5678 (local only)."
);
report.notes.push(
  "Headless Gate smoke without UI: npm run smoke"
);
report.notes.push(
  "Live n8n Gate e2e (n8n must be running + workflow active): npm run gate-e2e"
);

console.log(JSON.stringify(report, null, 2));
const failed =
  !report.n8nInstalled ||
  report.nodeMajor < 24 ||
  !report.isolatedVmOk ||
  report.notes.some((n) => n.startsWith("Missing"));
process.exit(failed ? 1 : 0);
