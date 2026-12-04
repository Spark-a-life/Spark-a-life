# Pack: connected-practice

**Role:** Decision-spine demonstration  
**Status:** Populated (P2 / M-B2) · teaching fixtures only  
**Runtime:** Static HTML — open `index.html` in any browser (no server, no API keys)

## What it does

1. Load a synthetic scenario (routine match or channel offset).
2. Run deterministic reconciliation checks (Implementation Truth).
3. Require named-owner attestation (Expert Truth).
4. Produce Advance / Hold / Escalate handoff + JSON record.
5. Keep external follow-up pending with a human.

## Truth boundary

Browser reconciliation is not approval. Matched totals do **not** authorise Advance when channels disagree. No auto-dispatch exists.

## Continue / Revise / Stop

- **Continue** if Advance requires matching editions and Hold fires on channel offsets even when totals match.
- **Revise** if the UI invites auto-dispatch without attestation.
- **Stop** if real ledger or personal data is loaded into this public pack.

## Dry-run

```sh
# From this directory — any local browser is enough
xdg-open index.html   # or open index.html on macOS / double-click on Windows
```

Manual check: select **Offsetting channel differences**, run checks, attest, confirm Advance is blocked, Hold prepares a handoff.
