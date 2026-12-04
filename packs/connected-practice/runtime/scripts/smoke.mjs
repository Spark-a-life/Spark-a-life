#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const engine = join(root, "scripts/local-engine.mjs");

function run(args) {
  return spawnSync(process.execPath, [engine, ...args], {
    encoding: "utf8",
    cwd: root,
  });
}

const cases = [
  {
    name: "routine-advance",
    args: ["--scenario", "routine", "--attest", "--decision", "advance"],
    expectOk: true,
  },
  {
    name: "offset-advance-blocked",
    args: ["--scenario", "offset", "--attest", "--decision", "advance"],
    expectOk: false,
  },
  {
    name: "offset-hold",
    args: ["--scenario", "offset", "--attest", "--decision", "hold"],
    expectOk: true,
  },
  {
    name: "no-attest-blocked",
    args: ["--scenario", "routine", "--decision", "advance"],
    expectOk: false,
  },
];

let failed = 0;
for (const c of cases) {
  const r = run(c.args);
  const ok = (r.status === 0) === c.expectOk;
  console.log(`${ok ? "PASS" : "FAIL"} ${c.name} (exit ${r.status})`);
  if (!ok) {
    failed += 1;
    console.log(r.stdout);
    console.log(r.stderr);
  }
}

if (failed) {
  console.error(`SMOKE FAIL ${failed}/${cases.length}`);
  process.exit(1);
}
console.log(`SMOKE PASS ${cases.length}/${cases.length}`);
