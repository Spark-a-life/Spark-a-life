# Pack: connected-practice

**Role:** Decision-spine demonstration + local n8n activation  
**Status:** Teaching fixtures · Gate rules enforced · estate HOLD  
**Runtimes:**
1. Static HTML canvas (`index.html`) — no install
2. Local n8n (`runtime/`) — full editor/executions on your machine

## What it does

1. Show a four-node workflow on a dotted canvas: **Frame → Reconcile → Verify → Decide**.
2. Click a node to configure it in the inspector.
3. Run deterministic reconciliation checks (Implementation Truth).
4. Require named-owner attestation at the Captain Gate (Expert Truth).
5. Produce Advance / Hold / Escalate handoff + JSON record.
6. Optionally execute the same Gate via **local n8n** or the loopback bridge API.

## REA vs n8n

[`morluto/rea`](https://github.com/morluto/rea) is reverse-engineering tooling. It does **not** replace n8n. See [`docs/REA_AND_N8N.md`](docs/REA_AND_N8N.md). This pack activates **real n8n locally** for product workflow features.

## Canvas dry-run (no install)

```sh
open index.html
# or: python3 -m http.server 8765 --bind 127.0.0.1
```

## Download for your machine

Portable zip (no `node_modules`, no private `.env`):

- [`downloads/connected-practice-local-n8n.zip`](downloads/connected-practice-local-n8n.zip)
- Setup notes: [`downloads/RUN-ON-LOCAL-N8N.md`](downloads/RUN-ON-LOCAL-N8N.md)

On GitHub: open that zip file → **Download raw file**. Or import only the Gate workflow into an n8n you already run:

- [`runtime/workflows/connected-practice.json`](runtime/workflows/connected-practice.json)

## Full local n8n

```sh
cd runtime
npm install
npm run start          # http://127.0.0.1:5678 on YOUR machine
npm run login-help     # probe configured local accounts
npm run import-workflow
npm run smoke          # headless Gate checks
npm run bridge         # http://127.0.0.1:5680 API for the canvas
```

Local accounts are configured in `runtime/.env` (gitignored) — do not commit real emails/passwords. Copy `runtime/.env.example`, then `cd runtime && npm run ensure-users` to add the second account without replacing the original owner.

In the canvas inspector, set **Runtime** to `Local bridge` once the bridge is running, then Execute workflow / Prepare handoff will call `http://127.0.0.1:5680/execute`.

## Truth boundary

Browser/n8n reconciliation is not approval. Matched totals do **not** authorise Advance when channels disagree. No auto-dispatch. Local n8n is a teaching runtime — not `wisegen-witness`, not production Action Gateway.

## Continue / Revise / Stop

- **Continue** if Advance requires matching editions and Hold fires on offsets; local `npm run smoke` passes.
- **Revise** if UI/runtime invites auto-dispatch without attestation.
- **Stop** if real ledger/personal data or live side-effect nodes are added to the public pack.
