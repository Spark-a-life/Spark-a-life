# Value pathways — implementable next moves

**Status:** P1→P2 sequential pathway **in execution** (Captain go-ahead 4 December 2026)  
**Date:** 4 December 2026 (Asia/Singapore)  
**Depends on:** `REPO_VISION.md` (Option D), `CAPTAIN_GATE.md` (G1–G8 adopted), ADR-000 accepted  
**Rule:** Preparation is not approval. Pack PASS is not estate PASS.

## 1. Intentionality by design

A next move is admitted only if it advances **one primary intent**, names a **refusal**, and has **Continue / Revise / Stop** criteria.

| Intent | Design question | Refusal |
| --- | --- | --- |
| **Identity** | What can the public truthfully say Spark-a-life is? | No platform / production gateway claim from the hub |
| **Portability** | What runs offline without secrets or subscriptions? | No pack that requires a paid API to demonstrate the doctrine |
| **Authority** | What stays Captain-gated and estate-bound? | No teaching chain imported as `wisegen-witness` truth |
| **Leverage** | What reduces founder re-explanation without lowering craft? | No Captain-network scale claim without effort measurement |
| **Offer** | What can a learner or client experience next week? | No novelty marketing without dated search scope |

If a proposed enhancement fails this table, it is inventory, not strategy.

## 2. Current state (facts)

| Fact | Evidence |
| --- | --- |
| M0 hub proposal exists on `cursor/portable-practice-hub-65f8` | PR #4 open, mergeable; G1–G8 still blank |
| Three older drafts still compete for root identity | PRs #1 monorepo, #2 AIOS root, #3 portfolio-on-AIOS (all draft) |
| Packs are stubs only | `PACK_MANIFEST.json` status `M0_STUBS_ONLY`; SHA-256 fields null |
| Estate admission remains HOLD | SID Triple-Check + CAPTAIN_GATE G5 |
| Source ZIPs for M1 were reviewed in the prior cycle | SOLVE v0.1.0, WiseGen v0.1.2 candidate, EAA connected-index fixtures — re-pin checksums at population time |

## 3. Move inventory (scored)

Scoring is deliberate, not precise: **Value** (who benefits), **Effort**, **Integrity fit** (preserves Gate / single authority), **Risk if done early**.

| ID | Move | Primary intent | Value | Effort | Integrity | Early risk | Window |
| --- | --- | --- | --- | --- | --- | --- | --- |
| M-A1 | Merge M0 hub (PR #4) | Identity | 5 | 2 | 5 | Low | NOW |
| M-A2 | Ratify G1–G8 in writing | Authority | 5 | 1 | 5 | None | NOW |
| M-A3 | Close or retarget PRs #1–#3 | Identity | 4 | 1 | 4 | Low | NOW |
| M-B1 | Populate `solve-saap` + checksum | Portability | 5 | 3 | 4 | Low | NEXT |
| M-B2 | Populate `connected-practice` | Portability | 5 | 3 | 5 | Low | NEXT |
| M-B3 | Populate `grounded-pilot` (teaching) | Portability | 4 | 4 | 4 | Med | NEXT |
| M-C1 | Redacted Odette-method exemplar | Offer | 4 | 2 | 4 | Med | THEN |
| M-C2 | Facilitator / coach 35-min runbook | Offer | 4 | 2 | 5 | Low | THEN |
| M-D1 | AIOS sibling repo (docs/schemas) | Identity | 3 | 2 | 3 | Low | LATER |
| M-D2 | Split **one** green module (not seven) | Leverage | 3 | 5 | 2 | Med | LATER |
| M-E1 | 14-day founder-effort baseline log | Leverage | 3 | 1 | 5 | None | PARALLEL |
| M-X1 | Estate witness / Beacon admit | Authority | 2* | 8 | 1 | High | HOLD |
| M-X2 | Live client / fine-dining AI pilot | Offer | 2* | 9 | 1 | High | HOLD |

\*Value rises sharply **after** P1–P2 exit; early value is illusory because overclaim destroys Identity intent.

## 4. Value-based pathways

Pathways are sequences, not backlogs. Do not start a later pathway’s first move until the prior pathway’s exit test passes — unless marked PARALLEL.

### P1 — Credibility Spine (primary unlock)

**Value:** Public coherence without overclaim.  
**Sequence:** `M-A2 → M-A1 → M-A3` with `M-E1` in parallel.  
**Exit test:** Hub README states the practice spine; G1–G8 signed or explicitly amended; no open draft claims to replace `main` with AIOS or a monorepo.  
**Continue:** Gates adopted with at most editorial amendments.  
**Revise:** Captain rewrites Identity intent (e.g. wants monorepo) — stop pack work until vision ADR is replaced.  
**Stop:** Any merge that puts Action Gateway or client corpora on the profile repo.

### P2 — Portable Practice (primary build)

**Value:** Anyone can experience the doctrine offline.  
**Sequence:** `M-B2 → M-B1 → M-B3` (demo → method → Captain training).  
**Why this order:** Connected Practice makes Advance/Hold/Escalate tangible in one sitting; SOLVE teaches inquiry without claiming production; Grounded Pilot is richest but easiest to misread as estate authority, so it lands third with loud teaching-only banners.  
**Exit test:** Manifest SHA-256 filled for ≥1 pack; one documented dry-run; grounded-pilot README states “not witness”.  
**Continue:** Offline run succeeds; no live side effects.  
**Revise:** Retrieval/abstention weak on teaching set — fix fixtures before offer language.  
**Stop:** Pack requires API keys, or review chain is described as production approval.

### P3 — Advisory Offer (commercial path)

**Value:** A bounded engagement or classroom that sells craft, not a platform.  
**Sequence:** after P2 exit → `M-C2 → M-C1`.  
**Why runbook before exemplar:** Delivery must be repeatable before proof-of-craft documents are published.  
**Exit test:** A facilitator can run 35 minutes from the pack alone; exemplar is redacted and labelled concept-case / teaching.  
**Continue:** Learners separate facts from hypotheses; Gate language stays intact.  
**Revise:** Exemplar reads as a client case — strip and re-label.  
**Stop:** Public novelty “first” claims without search scope (G8).

### P4 — Kernel & Modules (engineering path)

**Value:** Version-pinned siblings once the hub already carries the story.  
**Sequence:** after P2 exit → `M-D1` → **one** `M-D2` only.  
**Why one module:** PR #1 failed by staging seven packages without finishing the split. Choose the module with the strongest local suite and clearest Captain narrative.  
**Exit test:** Sibling repo tagged; hub links by version; profile README unchanged by the module tree.  
**Continue:** Local tests green; RELEASE_GATE partially checked with honesty.  
**Revise:** Module needs subscriptions to demo — demote to later.  
**Stop:** Re-absorbing modules into this hub.

### P5 — Estate Admit (integrity path)

**Value:** Authoritative witness without forking controls.  
**Sequence:** P1 complete + `M-E1` baseline + SID D1–D5 explicit → then consider `M-X1`. `M-X2` only after a domain evidence plan, not as a repo enhancement.  
**Exit test:** Real witness/Beacon interfaces inspected on a copy; teaching chains remain non-authoritative; founder hours show leverage, not overload.  
**Continue / Revise / Stop:** Use SID disposition language; default remains HOLD.

## 5. Recommended pathway choice

| Priority | Pathway | Rationale |
| --- | --- | --- |
| **1** | **P1 Credibility Spine** | Cheapest integrity win; clears four-PR identity conflict |
| **2** | **P2 Portable Practice** | Turns positioning into something runnable; highest teachability ROI |
| **3** | **P3 Advisory Offer** | Converts packs into a week-one engagement |
| **4** | **P4 Kernel & Modules** | Engineering leverage only after the story stands alone |
| **5** | **P5 Estate Admit** | High blast radius; intentional delay is the design |

**Not recommended now:** parallel pursuit of P4 and P5 with P2 unfinished; “populate all packs and split all modules” as one sprint; live novelty pilots as a substitute for Gate ratification.

## 6. Enhancements / revisions to existing artefacts

| Artefact | Keep | Revise | Enhance only when |
| --- | --- | --- | --- |
| PR #4 M0 hub | Option D, pack stubs, Gate table | After sign-off, mark G decisions; bump manifest when packs fill | Captain adopts G1–G2 |
| PR #1 monorepo | MULTI_REPO_SETUP ideas, module test notes | Close as root replacement; extract useful checklists into docs | P4 starts |
| PR #2 AIOS | v1.2 + ADR-001 decision-layer split | Do not merge to `main`; move to sibling | P4 / M-D1 |
| PR #3 portfolio | Playbook / journey coordination docs | Rebase narrative onto hub packs, not AIOS-as-root | After P1 |
| WiseGen v0.1.2 | Teaching GO, adversarial tests | Banner estate HOLD; no witness import | M-B3 |
| Odette brief | Method exemplar pattern | Redact / concept-case label for public hub | M-C1 |
| EAA index | Synthetic reconcile demo | Keep fixtures synthetic; add attestation copy | M-B2 |

## 7. Decision ask

Captain to choose one:

1. **Adopt P1→P2 as primary** (recommended) — sign G1–G8, merge M0, authorise pack population in the B2→B1→B3 order.  
2. **Amend Identity intent** — if the Captain wants the monorepo or AIOS on `main`, replace ADR-000 before any pack work.  
3. **Pause public hub work** — keep drafts closed/quiet; continue private estate only (state that explicitly).

No other enhancement should start until one of these three is written into `CAPTAIN_GATE.md`.
