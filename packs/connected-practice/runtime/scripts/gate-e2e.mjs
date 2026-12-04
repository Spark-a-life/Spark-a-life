#!/usr/bin/env node
/**
 * End-to-end Captain Gate against a running local n8n:
 * webhook → Wait → signed resume → Decide response on the original webhook.
 *
 * Prerequisites: npm run start (n8n up), workflow imported + active.
 */
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRuntimeEnv } from "./load-env.mjs";
import { LOCAL_OWNER } from "./local-owner.mjs";

loadRuntimeEnv();

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "../package.json"));
const { parse } = require("flatted");

const base = process.env.N8N_BASE_URL || "http://127.0.0.1:5678";
const email = process.env.N8N_EMAIL || LOCAL_OWNER.email;
const password = process.env.N8N_PASSWORD || LOCAL_OWNER.password;
if (!email || !password) {
  console.error(
    "gate-e2e needs N8N_ADDED_OWNER_EMAIL and N8N_LOCAL_OWNER_PASSWORD (via runtime/.env)."
  );
  process.exit(1);
}

async function jarLogin() {
  const res = await fetch(`${base}/rest/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emailOrLdapLoginId: email, password }),
  });
  const setCookie = res.headers.getSetCookie?.() || [];
  let cookieHeader = setCookie.map((c) => c.split(";")[0]).join("; ");
  if (!cookieHeader) {
    const raw = res.headers.get("set-cookie") || "";
    cookieHeader = raw
      .split(/,(?=\s*[^;]+=)/)
      .map((c) => c.split(";")[0].trim())
      .filter(Boolean)
      .join("; ");
  }
  if (!res.ok) {
    throw new Error(`Login failed: ${res.status} ${await res.text()}`);
  }
  if (!cookieHeader) throw new Error("Login succeeded but no session cookie returned");
  return cookieHeader;
}

async function api(cookie, path, init = {}) {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...(init.headers || {}),
      Cookie: cookie,
      "Content-Type": "application/json",
    },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { res, json };
}

function resumeUrlFromExecution(exec) {
  let data = exec.data;
  if (typeof data === "string") data = JSON.parse(data);
  const obj = Array.isArray(data) ? parse(JSON.stringify(data)) : data;
  const blob = JSON.stringify(obj);
  const match = blob.match(/https?:\/\/[^"\\]*webhook-waiting\/[^"\\]+/);
  if (!match) throw new Error("No webhook-waiting URL in execution data");
  return match[0];
}

async function waitForWaiting(cookie, notBeforeMs, seen, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const { json } = await api(cookie, "/rest/executions?status=waiting&limit=20");
    const results = json?.data?.results || [];
    const fresh = results
      .filter((r) => !seen.has(String(r.id)))
      .filter((r) => {
        const started = Date.parse(r.startedAt || r.createdAt || 0);
        return Number.isFinite(started) ? started >= notBeforeMs - 1000 : true;
      })
      .sort((a, b) => Date.parse(b.startedAt || 0) - Date.parse(a.startedAt || 0));
    if (fresh[0]) return String(fresh[0].id);
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error("Timed out waiting for Captain Gate Wait execution");
}

async function runCase(cookie, seen, { scenario, decision, expectOk, expectCode }) {
  const notBeforeMs = Date.now();
  const webhookPromise = fetch(`${base}/webhook/connected-practice`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenario,
      question: "Should the weekly sales briefing enter the internal review queue?",
    }),
  });

  const executionId = await waitForWaiting(cookie, notBeforeMs, seen);
  seen.add(executionId);

  const { json: execWrap } = await api(cookie, `/rest/executions/${executionId}?includeData=true`);
  const resumeUrl = resumeUrlFromExecution(execWrap.data);

  const resumeRes = await fetch(resumeUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      attested: true,
      decision,
      owner: "Practice owner",
      rationale:
        decision === "hold"
          ? "Channels disagree."
          : decision === "advance"
            ? "Attempt advance"
            : "Escalate for review",
    }),
  });
  const resumeText = await resumeRes.text();
  if (!resumeRes.ok) {
    throw new Error(`Resume failed (${resumeRes.status}): ${resumeText}`);
  }

  const webhookRes = await webhookPromise;
  const body = await webhookRes.json();
  const pass = Boolean(body.ok) === expectOk && body.code === expectCode;
  return { pass, body, executionId, resumeUrl };
}

const cases = [
  { scenario: "offset", decision: "hold", expectOk: true, expectCode: "hold" },
  { scenario: "offset", decision: "advance", expectOk: false, expectCode: "blocked" },
  { scenario: "routine", decision: "advance", expectOk: true, expectCode: "advance" },
];

const cookie = await jarLogin();
const seen = new Set();
const results = [];

for (const c of cases) {
  try {
    const r = await runCase(cookie, seen, c);
    results.push({
      name: `${c.scenario}-${c.decision}`,
      pass: r.pass,
      code: r.body.code,
      label: r.body.label,
    });
    console.log(
      `${r.pass ? "PASS" : "FAIL"} ${c.scenario}-${c.decision} → ${r.body.code} (${r.body.label})`
    );
  } catch (err) {
    results.push({
      name: `${c.scenario}-${c.decision}`,
      pass: false,
      error: String(err.message || err),
    });
    console.log(`FAIL ${c.scenario}-${c.decision}: ${err.message || err}`);
  }
}

const passed = results.filter((r) => r.pass).length;
console.log(`GATE-E2E ${passed}/${results.length}`);
process.exit(passed === results.length ? 0 : 1);
