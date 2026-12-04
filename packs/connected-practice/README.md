# Pack: connected-practice

**Role:** Decision-spine demonstration (n8n-like workflow canvas)  
**Status:** Populated (P2 / M-B2) · teaching fixtures only  
**Runtime:** Static HTML — open `index.html` in any browser (no server, no API keys, not an n8n runtime)

## What it does

1. Show a four-node workflow on a dotted canvas: **Frame → Reconcile → Verify → Decide**.
2. Click a node to configure it in the inspector (n8n-style side panel).
3. Run deterministic reconciliation checks (Implementation Truth).
4. Require named-owner attestation at the Captain Gate node (Expert Truth).
5. Produce Advance / Hold / Escalate handoff + JSON record.
6. Keep external follow-up pending with a human.

Use **Execute workflow** to step Frame → Reconcile automatically, then pause at Verify until you attest.

## Truth boundary

Browser reconciliation is not approval. Matched totals do **not** authorise Advance when channels disagree. No auto-dispatch exists. This shell mimics n8n’s node canvas for teaching only — it does not connect to n8n, webhooks, or live systems.

## Continue / Revise / Stop

- **Continue** if Advance requires matching editions and Hold fires on channel offsets even when totals match.
- **Revise** if the UI invites auto-dispatch without attestation.
- **Stop** if real ledger or personal data is loaded into this public pack.

## Dry-run

```sh
# From this directory — any local browser is enough
open index.html          # macOS
xdg-open index.html      # Linux
# or: python3 -m http.server 8765 --bind 127.0.0.1
```

Manual check: **Execute workflow** on Routine → attest → Advance. Reset → Offset scenario → confirm Advance blocked → Hold prepares a handoff.
