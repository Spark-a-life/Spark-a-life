# Portable packs

Packs are the implementable unit of the Spark-a-life public hub.

Each pack must:

1. Run offline (or on paper) without API keys.
2. Declare its truth boundary (what is statistical / implementation vs Captain judgement).
3. Ship a README with Continue / Revise / Stop criteria.
4. Appear in `/PACK_MANIFEST.json` with a SHA-256 once populated.
5. Use synthetic or teaching fixtures only unless the Captain authorises otherwise.

| Pack | Role | Status | Run |
| --- | --- | --- | --- |
| [`connected-practice`](connected-practice/) | Decision demo: reconcile → attest → decide | Populated · TEACHING_GO | Open `index.html` |
| [`solve-saap`](solve-saap/) | Method: SOLVE sensemaking classroom | Populated · TEACHING_GO | Follow `FACILITATOR.md` |
| [`grounded-pilot`](grounded-pilot/) | Captain training: offline 5R review | Populated · TEACHING_GO / estate HOLD | `python pilot.py index` |

Population order (P2): connected-practice → solve-saap → grounded-pilot.

Do not add a fourth pack until founder-effort logging (G6) shows curation remains sustainable.
