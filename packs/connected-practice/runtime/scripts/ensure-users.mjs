#!/usr/bin/env node
/**
 * Ensure the configured added account exists without replacing the original owner.
 * Emails/passwords come from env / runtime/.env only.
 */
import { loadRuntimeEnv } from "./load-env.mjs";
import {
  ADDED_OWNER,
  ORIGINAL_OWNER,
  missingAccountEnv,
  ownerDisplayName,
} from "./local-owner.mjs";

loadRuntimeEnv();

const base = process.env.N8N_BASE_URL || "http://127.0.0.1:5678";
const missing = missingAccountEnv();
if (missing.length) {
  console.error("Missing required env:", missing.join(", "));
  console.error("Copy runtime/.env.example to runtime/.env and fill values (do not commit .env).");
  process.exit(1);
}

async function login(email, password) {
  const res = await fetch(`${base}/rest/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emailOrLdapLoginId: email, password }),
  });
  if (!res.ok) return null;
  const setCookie = res.headers.getSetCookie?.() || [];
  let cookie = setCookie.map((c) => c.split(";")[0]).join("; ");
  if (!cookie) {
    cookie = (res.headers.get("set-cookie") || "")
      .split(/,(?=\s*[^;]+=)/)
      .map((c) => c.split(";")[0].trim())
      .filter(Boolean)
      .join("; ");
  }
  const body = await res.json();
  return { cookie, user: body.data };
}

async function listUsers(cookie) {
  const res = await fetch(`${base}/rest/users`, {
    headers: { Cookie: cookie, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`list users failed: ${res.status} ${await res.text()}`);
  const body = await res.json();
  return body?.data?.items || [];
}

async function inviteAdded(cookie) {
  const res = await fetch(`${base}/rest/invitations`, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify([{ email: ADDED_OWNER.email, role: ADDED_OWNER.role }]),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`invite failed: ${res.status} ${text.slice(0, 300)}`);
  }
  if (!res.ok) throw new Error(`invite failed: ${res.status} ${text.slice(0, 300)}`);
  return json?.data?.[0];
}

async function acceptInvite(inviteAcceptUrl) {
  const url = new URL(inviteAcceptUrl);
  const token = url.searchParams.get("token");
  if (!token) throw new Error("invite URL missing token");
  const res = await fetch(`${base}/rest/invitations/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      firstName: ADDED_OWNER.firstName,
      lastName: ADDED_OWNER.lastName || " ",
      password: ADDED_OWNER.password,
    }),
  });
  if (!res.ok) throw new Error(`accept invite failed: ${res.status} ${await res.text()}`);
  return await res.json();
}

console.log("Connected Practice — ensure both accounts");
console.log(
  `  Original owner: ${ORIGINAL_OWNER.email} (${ownerDisplayName(ORIGINAL_OWNER)})`
);
console.log(
  `  Added account:  ${ADDED_OWNER.email} (${ownerDisplayName(ADDED_OWNER)})`
);
console.log("");

const originalPassword = process.env.N8N_ORIGINAL_OWNER_PASSWORD || "";
const session =
  (originalPassword && (await login(ORIGINAL_OWNER.email, originalPassword))) ||
  (await login(ADDED_OWNER.email, ADDED_OWNER.password));

if (!session) {
  console.error(
    "Could not sign in. Set N8N_ORIGINAL_OWNER_PASSWORD for the original owner, or sign in with the added account if already active."
  );
  process.exit(1);
}

const users = await listUsers(session.cookie);
console.log(`Users now (${users.length}):`);
for (const u of users) {
  console.log(
    `  - ${u.email}  role=${u.role}  pending=${Boolean(u.isPending)}  name=${[u.firstName, u.lastName].filter(Boolean).join(" ") || "(unset)"}`
  );
}

const hasOriginal = users.some((u) => u.email === ORIGINAL_OWNER.email);
const added = users.find((u) => u.email === ADDED_OWNER.email);

if (!hasOriginal) {
  console.warn(
    `Warning: ${ORIGINAL_OWNER.email} is not in this instance. This pack will not create/replace the global owner. Complete first-run setup as that owner in the UI, then rerun.`
  );
}

if (!added) {
  console.log(`Inviting ${ADDED_OWNER.email} as ${ADDED_OWNER.role}…`);
  const invite = await inviteAdded(session.cookie);
  if (invite?.user?.inviteAcceptUrl) {
    await acceptInvite(invite.user.inviteAcceptUrl);
    console.log(`Accepted invite for ${ADDED_OWNER.email}`);
  } else if (invite?.error) {
    console.error("Invite error:", invite.error);
    process.exit(1);
  }
} else if (added.isPending) {
  const linkRes = await fetch(`${base}/rest/users/${added.id}/invite-link`, {
    method: "POST",
    headers: { Cookie: session.cookie, "Content-Type": "application/json" },
  });
  const linkBody = await linkRes.json();
  if (!linkRes.ok || !linkBody?.link) {
    throw new Error(`Could not get invite link for pending ${ADDED_OWNER.email}`);
  }
  await acceptInvite(linkBody.link);
  console.log(`Completed pending invite for ${ADDED_OWNER.email}`);
} else {
  console.log(`${ADDED_OWNER.email} already present — left unchanged.`);
}

const finalUsers = await listUsers(session.cookie);
console.log("");
console.log(`Done. ${finalUsers.length} account(s):`);
for (const u of finalUsers) {
  console.log(
    `  - ${u.email}  role=${u.role}  name=${[u.firstName, u.lastName].filter(Boolean).join(" ") || "(unset)"}`
  );
}
