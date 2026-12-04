#!/usr/bin/env node
/**
 * Local Connected Practice API bridge.
 * Activates Gate execution on loopback without requiring the browser to talk to
 * the Cloud Agent. Optionally notes n8n UI URL when present.
 *
 * Endpoints:
 *   GET  /health
 *   GET  /scenarios
 *   POST /execute   { scenario, question, attested, decision, owner, rationale }
 */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decide, reconcile } from "./gate-lib.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const scenarios = JSON.parse(
  readFileSync(join(__dirname, "../fixtures/scenarios.json"), "utf8")
);
const PORT = Number(process.env.CP_BRIDGE_PORT || 5680);

function send(res, status, body) {
  const data = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  });
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    return send(res, 204, {});
  }
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, {
      ok: true,
      service: "connected-practice-bridge",
      n8nUi: "http://127.0.0.1:5678",
      teachingOnly: true,
      reaNote: "morluto/rea is reverse-engineering tooling; this bridge runs Gate logic locally.",
    });
  }

  if (req.method === "GET" && url.pathname === "/scenarios") {
    return send(res, 200, scenarios);
  }

  if (req.method === "POST" && url.pathname === "/execute") {
    try {
      const body = await readBody(req);
      const scenario = scenarios[body.scenario || "routine"];
      if (!scenario) return send(res, 400, { ok: false, error: "unknown scenario" });
      const checks = reconcile(scenario);
      const result = decide({
        checks,
        decision: body.decision,
        attested: Boolean(body.attested),
        owner: body.owner,
        rationale: body.rationale,
        question:
          body.question ||
          "Should the weekly sales briefing enter the internal review queue?",
        scenario,
      });
      return send(res, result.ok ? 200 : 409, {
        nodeTrace: [
          { id: "frame", status: "done" },
          { id: "reconcile", status: "done", checks },
          { id: "verify", status: body.attested ? "done" : "waiting_for_captain" },
          { id: "decide", status: result.ok ? "done" : "blocked", ...result },
        ],
        result,
      });
    } catch (err) {
      return send(res, 400, { ok: false, error: String(err.message || err) });
    }
  }

  return send(res, 404, { ok: false, error: "not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Connected Practice bridge on http://127.0.0.1:${PORT}`);
  console.log("POST /execute  ·  GET /health  ·  teaching only");
});
