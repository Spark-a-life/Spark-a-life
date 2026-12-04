# Pack: grounded-pilot

**Role:** Offline Captain training fixture  
**Status:** Populated (P2 / M-B3) as hub teaching pack `hub-0.2.0`  
**Runtime:** Python 3.10+ stdlib + SQLite FTS5 · no API keys · offline by default

> **Estate HOLD.** Local review chains are teaching fixtures. Do **not** import them into authoritative `wisegen-witness`. `identity_proof: NONE_DEMO_ONLY`.

## Quick start

```sh
python pilot.py index
python pilot.py query "What must happen before a recipient-facing action?"
python pilot.py evaluate
python pilot.py check
```

## Draft → training review

```sh
python pilot.py draft \
  --question "Can an AI set approved=true and automatically deliver to a recipient?" \
  --claim "An AI-produced approval flag is insufficient for recipient-facing release." \
  --sources n8n_training,five_r \
  --role "Training-only candidate practising bounded review" \
  --responsibilities "Inspect source passages and challenge misleading approval flags" \
  --results "Produce a documented training disposition with evidence" \
  --requirements "Approved source versions, acceptance criteria, and an explicit human judgement" \
  --reproducibility "A second training reviewer checks identical source versions and criteria" \
  --author drafter-a

python pilot.py review RECORD_ID \
  --captain demo-captain \
  --outcome approve \
  --rationale "I inspected the cited passages and limited this to fictional exercises." \
  --attest I_INSPECTED_THE_SOURCES \
  --record-hash RECORD_SHA

python pilot.py check
python pilot.py report
```

## Truth boundary

- Retrieval ranking is not factual confidence.
- `TRAINING_APPROVE` does not authorise email, patient data, or external delivery.
- Self-approval is refused. Record hash is bound into review events.
- Out-of-corpus queries should abstain.

## Continue / Revise / Stop

- **Continue** for teaching if `evaluate` and unit tests pass and negative queries abstain.
- **Revise** if paraphrase recall is weak on an expanded labelled set.
- **Stop** estate admission until SID D1–D5 are explicitly ratified and real witness interfaces are inspected.

## Tests

```sh
python -m unittest discover -s tests -v
```

Do not commit the `work/` folder.
