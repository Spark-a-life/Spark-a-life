# REA vs local n8n for Connected Practice

## What [morluto/rea](https://github.com/morluto/rea) is

REA (**Reverse Engineer Anything**) is an MIT-licensed MCP/CLI for inspecting binaries, Electron/JS apps, .NET, websites, and runtime behaviour. Its pattern is: *see a feature → gather evidence → rebuild a version for your project*.

It is **not** a workflow automation product and does not provide n8n’s editor, executions, credentials store, or node catalog.

## Why we do not reverse-engineer n8n with REA here

n8n is already an open-source / fair-code product with a public repository and npm package. For Spark-a-life’s portable pack, the lawful and maintainable path is:

1. **Activate real n8n locally** via npm (`packs/connected-practice/runtime`).
2. **Import** the Connected Practice Gate workflow.
3. Keep **Captain attestation** as an explicit Wait / resume step — never auto-dispatch.

Using REA to reverse-engineer n8n would add Hopper/Ghidra/IDA complexity without improving on reading n8n’s published interfaces. REA remains useful later if we must inspect an *opaque* proprietary host; it is the wrong tool for this pack.

## What “full-fledged n8n locally” means in this repo

Requires **Node.js 24+**. Activate with `cd packs/connected-practice/runtime && npm install && npm run start`.

Sign in on **your** machine at `http://127.0.0.1:5678`. Configure original/added accounts via `runtime/.env` (never commit real emails/passwords). Use `npm run ensure-users` / `npm run login-help`. Do not overwrite the original owner. Do not use a remote agent URL.

| Capability | How it is activated |
| --- | --- |
| Visual workflow editor | Local n8n UI (`http://127.0.0.1:5678`) |
| Executions history | n8n execution log in local user folder (`.n8n-data/`, gitignored) |
| Credentials / variables | n8n local store under `.n8n-data/` |
| Webhook trigger | Workflow webhook path `connected-practice` |
| Captain Gate | Wait node (POST resume) — signed `webhook-waiting` URL; attestation required |
| Live Gate proof | `npm run gate-e2e` against a running local n8n |
| Headless smoke (no UI) | `npm run execute-local` / `npm run smoke` using the same Gate rules |
| Canvas bridge | `npm run bridge` → `http://127.0.0.1:5680/execute` |

## Authority boundary

- Local n8n is a **teaching and practice runtime**, not `wisegen-witness` and not production Action Gateway authority.
- External side effects (email, Slack, live ledgers) stay disabled in the shipped workflow.
- Doctrine unchanged: *AI proposes. Evidence informs. Captains verify. Humans decide.*
