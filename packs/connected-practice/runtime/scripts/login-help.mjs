#!/usr/bin/env node
/**
 * Print local sign-in guidance. Account emails come from env / .env only.
 */
import { loadRuntimeEnv } from "./load-env.mjs";
import {
  ADDED_OWNER,
  ORIGINAL_OWNER,
  listLocalAccounts,
  missingAccountEnv,
  ownerDisplayName,
} from "./local-owner.mjs";

loadRuntimeEnv();

const base = process.env.N8N_BASE_URL || "http://127.0.0.1:5678";
const missing = missingAccountEnv();

console.log("Connected Practice — local n8n sign-in");
console.log("");
console.log("  Open on THIS machine:  " + base);
console.log("");
if (missing.length) {
  console.log("  Missing env (copy runtime/.env.example → .env):");
  for (const key of missing) console.log("    - " + key);
  console.log("");
}
for (const account of listLocalAccounts()) {
  console.log(`  ${account.kind}`);
  console.log(`    Display name: ${account.displayName}`);
  console.log(`    Email:        ${account.email}`);
  console.log(`    Password:     ${account.passwordNote}`);
  console.log("");
}
console.log("Notes:");
console.log("  • Do not commit real emails or passwords — use runtime/.env (gitignored).");
console.log("  • This pack must not overwrite the original owner account.");
console.log("  • 127.0.0.1 only works on the machine running npm run start.");
console.log("  • Add the second account with: npm run ensure-users");
console.log("");

const skipProbe = process.argv.includes("--no-probe");
if (skipProbe) process.exit(missing.length ? 1 : 0);

try {
  const settings = await fetch(`${base}/rest/settings`);
  if (!settings.ok) {
    console.log(`Probe: n8n not reachable at ${base} (start it with: npm run start)`);
    process.exit(0);
  }
  const body = await settings.json();
  if (body?.data?.userManagement?.showSetupOnFirstLoad) {
    console.log(
      "Probe: first-run setup is showing — create the original owner in the UI (your admin email), then npm run ensure-users."
    );
    process.exit(1);
  }

  if (!ADDED_OWNER.email || !ADDED_OWNER.password) {
    console.log("Probe: skipped added-account login (set N8N_ADDED_OWNER_EMAIL and N8N_LOCAL_OWNER_PASSWORD).");
  } else {
    const addedLogin = await fetch(`${base}/rest/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        emailOrLdapLoginId: ADDED_OWNER.email,
        password: ADDED_OWNER.password,
      }),
    });
    if (addedLogin.ok) {
      const payload = await addedLogin.json();
      const user = payload?.data || {};
      console.log(
        `Probe: added-account login OK (${[user.firstName, user.lastName].filter(Boolean).join(" ") || ownerDisplayName(ADDED_OWNER)})`
      );
    } else {
      console.log(
        `Probe: added-account login failed (${addedLogin.status}). Run: npm run ensure-users`
      );
    }
  }

  const originalPassword = process.env.N8N_ORIGINAL_OWNER_PASSWORD;
  if (ORIGINAL_OWNER.email && originalPassword) {
    const originalLogin = await fetch(`${base}/rest/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        emailOrLdapLoginId: ORIGINAL_OWNER.email,
        password: originalPassword,
      }),
    });
    console.log(
      originalLogin.ok
        ? "Probe: original-owner login OK"
        : `Probe: original-owner login failed (${originalLogin.status})`
    );
  } else {
    console.log(
      "Probe: skipped original-owner login (set N8N_ORIGINAL_OWNER_EMAIL and N8N_ORIGINAL_OWNER_PASSWORD to test)."
    );
  }
} catch (err) {
  console.log(`Probe: n8n not reachable at ${base} — ${err.message || err}`);
  console.log("Start it with: npm run start");
}
