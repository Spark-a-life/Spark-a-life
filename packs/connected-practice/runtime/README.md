# Connected Practice — local n8n runtime

Activates **real n8n** on your machine for the Connected Practice Gate workflow, plus a headless engine/bridge for smoke tests.

## Important: REA is not n8n

[`morluto/rea`](https://github.com/morluto/rea) is reverse-engineering tooling (MCP/CLI). See [`../docs/REA_AND_N8N.md`](../docs/REA_AND_N8N.md). This folder uses the **n8n npm package** for the workflow product features (editor, executions, wait/resume).

## Prerequisites

- **Node.js 24+** (n8n 2.50.x engines)
- Network once, to `npm install` (n8n and its dependencies)
- Build tools if `isolated-vm` needs a local rebuild (`npm run rebuild-native`)

## Quick start (full n8n UI locally)

```sh
cd packs/connected-practice/runtime
npm install
npm run doctor
npm run start
```

Open **http://127.0.0.1:5678** on the **same machine** that ran `npm run start` (not a remote Cloud Agent URL).

### Accounts (configure locally — do not commit)

Real emails and passwords stay in `runtime/.env` (gitignored). Start from the template:

```sh
cp .env.example .env
# edit .env with your original-owner and added-account values
```

| Kind | Env vars |
| --- | --- |
| Original owner (unchanged by this pack) | `N8N_ORIGINAL_OWNER_EMAIL` (+ optional name vars / `N8N_ORIGINAL_OWNER_PASSWORD` for ensure-users) |
| Added teaching account | `N8N_ADDED_OWNER_EMAIL`, `N8N_ADDED_OWNER_FIRST_NAME`, `N8N_LOCAL_OWNER_PASSWORD` |

`npm run start` does **not** overwrite the original owner by default.

To add / complete the second account without replacing the original owner:

```sh
npm run ensure-users
npm run login-help
```

Then:

```sh
npm run import-workflow
```

Activate **Connected Practice Gate** in the n8n UI. The webhook path is `connected-practice`. The **Captain Gate Wait** node pauses until you resume the signed `webhook-waiting` URL with attested decision JSON.

Against a running instance you can also prove the Gate path with:

```sh
npm run gate-e2e
```

Side-effect nodes (email, Slack, production DBs) are **not** included in the shipped workflow.

## Headless Gate (no UI)

```sh
npm run smoke
npm run execute-local -- --scenario offset --attest --decision hold
npm run bridge   # http://127.0.0.1:5680/execute
```

## Authority boundary

Teaching / practice runtime only. Not `wisegen-witness`. Not production Action Gateway. External follow-up remains with a human.
