/**
 * Local n8n account config for Connected Practice.
 *
 * Real emails/passwords must come from environment (or a local .env you do not commit).
 * This pack never hardcodes personal addresses or secrets in source.
 *
 * Env-managed owner overwrite is OFF by default so start never replaces an existing owner.
 */
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "../package.json"));

function requiredEnv(name) {
  const value = process.env[name];
  if (value && value.trim()) return value.trim();
  return "";
}

/** Teaching password for the added account only — set via env, never committed. */
export const TEACHING_PASSWORD = requiredEnv("N8N_LOCAL_OWNER_PASSWORD");

/** Original instance owner — password stays theirs; this pack must not change it. */
export const ORIGINAL_OWNER = {
  email: requiredEnv("N8N_ORIGINAL_OWNER_EMAIL"),
  firstName: requiredEnv("N8N_ORIGINAL_OWNER_FIRST_NAME") || "Owner",
  lastName: requiredEnv("N8N_ORIGINAL_OWNER_LAST_NAME"),
  role: "global:owner",
};

/** Second local account for teaching access — invite via ensure-users. */
export const ADDED_OWNER = {
  email: requiredEnv("N8N_ADDED_OWNER_EMAIL"),
  firstName: requiredEnv("N8N_ADDED_OWNER_FIRST_NAME") || "Spark-a-life",
  lastName: requiredEnv("N8N_ADDED_OWNER_LAST_NAME"),
  password: TEACHING_PASSWORD,
  role: "global:admin",
};

/** Used by gate-e2e automation when ADDED_* env is set. */
export const LOCAL_OWNER = {
  email: ADDED_OWNER.email,
  firstName: ADDED_OWNER.firstName,
  lastName: ADDED_OWNER.lastName,
  password: ADDED_OWNER.password,
};

export function ownerDisplayName(user = ADDED_OWNER) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ");
}

export function missingAccountEnv() {
  const missing = [];
  if (!ORIGINAL_OWNER.email) missing.push("N8N_ORIGINAL_OWNER_EMAIL");
  if (!ADDED_OWNER.email) missing.push("N8N_ADDED_OWNER_EMAIL");
  if (!TEACHING_PASSWORD) missing.push("N8N_LOCAL_OWNER_PASSWORD");
  return missing;
}

export function listLocalAccounts() {
  return [
    {
      kind: "original owner",
      email: ORIGINAL_OWNER.email || "(set N8N_ORIGINAL_OWNER_EMAIL)",
      displayName: ORIGINAL_OWNER.email
        ? ownerDisplayName(ORIGINAL_OWNER)
        : "(configure via env)",
      passwordNote: "existing password (not set by this pack)",
    },
    {
      kind: "added account",
      email: ADDED_OWNER.email || "(set N8N_ADDED_OWNER_EMAIL)",
      displayName: ADDED_OWNER.email
        ? ownerDisplayName(ADDED_OWNER)
        : "(configure via env)",
      passwordNote: TEACHING_PASSWORD
        ? "(from N8N_LOCAL_OWNER_PASSWORD)"
        : "(set N8N_LOCAL_OWNER_PASSWORD)",
    },
  ];
}

/**
 * Only when explicitly enabled: bootstrap a blank DB owner from env.
 * Never enable this against an existing production/personal n8n DB.
 */
export function ownerEnvBlock() {
  if (process.env.N8N_INSTANCE_OWNER_MANAGED_BY_ENV !== "true") {
    return {
      N8N_MFA_ENABLED: process.env.N8N_MFA_ENABLED || "false",
    };
  }
  if (!ORIGINAL_OWNER.email) {
    throw new Error(
      "N8N_INSTANCE_OWNER_MANAGED_BY_ENV=true requires N8N_ORIGINAL_OWNER_EMAIL"
    );
  }
  const bcrypt = require("bcryptjs");
  const bootstrapPassword =
    process.env.N8N_BOOTSTRAP_OWNER_PASSWORD || TEACHING_PASSWORD;
  if (!process.env.N8N_INSTANCE_OWNER_PASSWORD_HASH && !bootstrapPassword) {
    throw new Error(
      "Provide N8N_INSTANCE_OWNER_PASSWORD_HASH or N8N_BOOTSTRAP_OWNER_PASSWORD / N8N_LOCAL_OWNER_PASSWORD"
    );
  }
  const password =
    process.env.N8N_INSTANCE_OWNER_PASSWORD_HASH ||
    bcrypt.hashSync(bootstrapPassword, 10);
  return {
    N8N_INSTANCE_OWNER_MANAGED_BY_ENV: "true",
    N8N_INSTANCE_OWNER_EMAIL: ORIGINAL_OWNER.email,
    N8N_INSTANCE_OWNER_FIRST_NAME: ORIGINAL_OWNER.firstName,
    N8N_INSTANCE_OWNER_LAST_NAME: ORIGINAL_OWNER.lastName,
    N8N_INSTANCE_OWNER_PASSWORD_HASH: password,
    N8N_MFA_ENABLED: process.env.N8N_MFA_ENABLED || "false",
  };
}
