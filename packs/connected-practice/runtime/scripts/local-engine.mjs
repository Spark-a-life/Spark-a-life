#!/usr/bin/env node
/**
 * Headless Gate engine — same rules as the canvas / n8n workflow.
 * Usage:
 *   node scripts/local-engine.mjs --scenario routine --attest --decision advance
 *   node scripts/local-engine.mjs --scenario offset --attest --decision hold
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decide, reconcile } from "./gate-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(
  readFileSync(join(__dirname, "../fixtures/scenarios.json"), "utf8")
);

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  if (!v || v.startsWith("--")) return true;
  return v;
}

const scenarioKey = String(arg("scenario", "routine"));
const decision = String(arg("decision", ""));
const attested = Boolean(arg("attest", false));
const owner = String(arg("owner", "Practice owner"));
const rationale = String(arg("rationale", ""));
const question = String(
  arg("question", "Should the weekly sales briefing enter the internal review queue?")
);

const scenario = scenarios[scenarioKey];
if (!scenario) {
  console.error(`Unknown scenario: ${scenarioKey}`);
  process.exit(2);
}

const checks = reconcile(scenario);
const result = decide({
  checks,
  decision,
  attested,
  owner,
  rationale,
  question,
  scenario,
});

const out = {
  nodeTrace: [
    { id: "frame", status: "done" },
    { id: "reconcile", status: "done", checks },
    { id: "verify", status: attested ? "done" : "waiting_for_captain" },
    {
      id: "decide",
      status: result.ok ? "done" : "blocked",
      code: result.code,
      label: result.label,
    },
  ],
  result,
};
console.log(JSON.stringify(out, null, 2));
process.exit(result.ok ? 0 : 1);
