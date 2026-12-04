#!/usr/bin/env python3
"""Offline grounded pilot — teaching fixture only.

AI proposes. Evidence informs. Captains verify. Humans decide.
No authentic identity. No estate witness. No external side effects.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sqlite3
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORK = ROOT / "work"
DB = WORK / "index.sqlite"
RECORDS = WORK / "records"
CHAIN = WORK / "review_chain.jsonl"
MANIFEST = WORK / "index_manifest.json"
STOPWORDS = {
    "a", "an", "the", "and", "or", "to", "of", "for", "in", "on", "is", "are",
    "be", "by", "with", "as", "at", "from", "that", "this", "it", "can", "what",
}


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_sources() -> dict:
    return json.loads((ROOT / "config" / "sources.json").read_text(encoding="utf-8"))


def load_captains() -> dict:
    return json.loads((ROOT / "config" / "captains.json").read_text(encoding="utf-8"))


def source_fingerprint(cfg: dict) -> dict:
    items = []
    for src in cfg["sources"]:
        path = ROOT / src["path"]
        items.append(
            {
                "id": src["id"],
                "path": src["path"],
                "status": src["status"],
                "version": src["version"],
                "sha256": sha256_file(path) if path.exists() else None,
            }
        )
    captains = ROOT / "config" / "captains.json"
    return {
        "sources": items,
        "captains_sha256": sha256_file(captains),
        "created_at": utc_now(),
    }


def ensure_work() -> None:
    WORK.mkdir(exist_ok=True)
    RECORDS.mkdir(exist_ok=True)


def connect() -> sqlite3.Connection:
    ensure_work()
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con


def cmd_index(_: argparse.Namespace) -> int:
    ensure_work()
    cfg = load_sources()
    if DB.exists():
        DB.unlink()
    con = connect()
    con.execute(
        """
        CREATE VIRTUAL TABLE passages USING fts5(
            source_id UNINDEXED,
            path UNINDEXED,
            version UNINDEXED,
            status UNINDEXED,
            start_line UNINDEXED,
            end_line UNINDEXED,
            text,
            tokenize='porter'
        )
        """
    )
    count = 0
    for src in cfg["sources"]:
        path = ROOT / src["path"]
        text = path.read_text(encoding="utf-8")
        lines = text.splitlines()
        # one passage per non-empty paragraph block
        buf: list[str] = []
        start = 1
        for i, line in enumerate(lines, start=1):
            if line.strip():
                if not buf:
                    start = i
                buf.append(line)
            elif buf:
                passage = "\n".join(buf).strip()
                con.execute(
                    "INSERT INTO passages VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (
                        src["id"],
                        src["path"],
                        src["version"],
                        src["status"],
                        start,
                        i - 1,
                        passage,
                    ),
                )
                count += 1
                buf = []
        if buf:
            passage = "\n".join(buf).strip()
            con.execute(
                "INSERT INTO passages VALUES (?, ?, ?, ?, ?, ?, ?)",
                (
                    src["id"],
                    src["path"],
                    src["version"],
                    src["status"],
                    start,
                    len(lines),
                    passage,
                ),
            )
            count += 1
    con.commit()
    con.close()
    MANIFEST.write_text(json.dumps(source_fingerprint(cfg), indent=2) + "\n", encoding="utf-8")
    approved = sum(1 for s in cfg["sources"] if s["status"] == "approved_for_training")
    print(f"INDEXED {approved} approved sources (+ withdrawn retained); {count} passages")
    print("TEACHING ONLY — not estate witness; identity_proof=NONE_DEMO_ONLY")
    return 0


def stale_index() -> str | None:
    if not MANIFEST.exists() or not DB.exists():
        return "HOLD: NO INDEX — run: python pilot.py index"
    current = source_fingerprint(load_sources())
    saved = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if current["captains_sha256"] != saved.get("captains_sha256"):
        return "HOLD: STALE INDEX — captains registry changed; reindex"
    by_id = {s["id"]: s for s in saved["sources"]}
    for s in current["sources"]:
        old = by_id.get(s["id"])
        if not old or old.get("sha256") != s["sha256"] or old.get("status") != s["status"]:
            return "HOLD: STALE INDEX — source changed; reindex"
    return None


def tokens(query: str) -> list[str]:
    words = re.findall(r"[A-Za-z0-9_]+", query.lower())
    kept = [w for w in words if w not in STOPWORDS and len(w) > 1]
    return kept or words


def search(query: str, include_withdrawn: bool = False, limit: int = 5) -> list[dict]:
    hold = stale_index()
    if hold:
        raise RuntimeError(hold)
    toks = tokens(query)
    if not toks:
        return []
    match = " OR ".join(toks)
    con = connect()
    sql = """
        SELECT source_id, path, version, status, start_line, end_line, text,
               bm25(passages) AS score
        FROM passages
        WHERE passages MATCH ?
    """
    if not include_withdrawn:
        sql += " AND status = 'approved_for_training'"
    sql += " ORDER BY score LIMIT ?"
    rows = list(con.execute(sql, (match, limit)))
    con.close()
    # BM25 in FTS5: lower is better; convert to a non-negative display rank
    out = []
    for r in rows:
        score = float(r["score"])
        # abstain if extremely weak (OR match on stopword-stripped short queries can still hit)
        out.append(
            {
                "source_id": r["source_id"],
                "path": r["path"],
                "version": r["version"],
                "status": r["status"],
                "start_line": r["start_line"],
                "end_line": r["end_line"],
                "text": r["text"],
                "bm25": score,
            }
        )
    # Floor: if best bm25 is weak (greater than -0.5 on typical small corpora, bm25 is negative)
    # FTS5 bm25 returns negative numbers; closer to zero is weaker. Require best <= -0.8
    if not out or out[0]["bm25"] > -0.5:
        return []
    return out


def cmd_query(args: argparse.Namespace) -> int:
    try:
        hits = search(args.query)
    except RuntimeError as e:
        print(str(e))
        return 2
    if args.json:
        print(json.dumps({"query": args.query, "hits": hits, "abstained": not hits}, indent=2))
        return 0
    if not hits:
        print("ABSTAIN: no approved passage met the score floor")
        return 0
    for i, h in enumerate(hits, 1):
        print(f"{i}. {h['source_id']} L{h['start_line']}-{h['end_line']} (bm25={h['bm25']:.3f})")
        print(h["text"][:280].replace("\n", " "))
        print()
    print("Retrieval is not verification. Inspect primary sources before any claim.")
    return 0


def record_path(rid: str) -> Path:
    return RECORDS / f"{rid}.json"


def canonical_record(rec: dict) -> str:
    return json.dumps(rec, sort_keys=True, separators=(",", ":"))


def cmd_draft(args: argparse.Namespace) -> int:
    hold = stale_index()
    if hold:
        print(hold)
        return 2
    try:
        hits = search(args.question)
    except RuntimeError as e:
        print(str(e))
        return 2
    if any(h["status"] == "withdrawn" for h in hits):
        print("HOLD: withdrawn source cited")
        return 2
    sources = []
    for sid in [s.strip() for s in args.sources.split(",") if s.strip()]:
        path = None
        for s in load_sources()["sources"]:
            if s["id"] == sid:
                if s["status"] == "withdrawn":
                    print(f"HOLD: cannot draft from withdrawn source {sid}")
                    return 2
                path = ROOT / s["path"]
                sources.append({"id": sid, "sha256": sha256_file(path), "version": s["version"]})
                break
        if path is None:
            print(f"HOLD: unknown source {sid}")
            return 2
    five_r = {
        "role": args.role,
        "responsibilities": args.responsibilities,
        "results": args.results,
        "requirements": args.requirements,
        "reproducibility": args.reproducibility,
    }
    for k, v in five_r.items():
        if len(v.strip()) < 8:
            print(f"HOLD: 5R field '{k}' too short")
            return 2
    rid = uuid.uuid4().hex[:16]
    rec = {
        "id": rid,
        "status": "PENDING_REVIEW",
        "question": args.question,
        "claim": args.claim,
        "sources": sources,
        "five_r": five_r,
        "retrieval_hits": [
            {"source_id": h["source_id"], "start_line": h["start_line"], "end_line": h["end_line"]}
            for h in hits[:5]
        ],
        "author": args.author or "anonymous-drafter",
        "created_at": utc_now(),
    }
    rec["record_sha256"] = sha256_text(canonical_record({k: v for k, v in rec.items() if k != "record_sha256"}))
    record_path(rid).write_text(json.dumps(rec, indent=2) + "\n", encoding="utf-8")
    print(f"DRAFT {rid}")
    print("TEACHING ONLY — not production approval")
    return 0


def append_event(event: dict) -> None:
    ensure_work()
    with CHAIN.open("a", encoding="utf-8") as f:
        f.write(json.dumps(event, sort_keys=True) + "\n")


def cmd_review(args: argparse.Namespace) -> int:
    hold = stale_index()
    if hold:
        print(hold)
        return 2
    path = record_path(args.record_id)
    if not path.exists():
        print("HOLD: unknown record")
        return 2
    rec = json.loads(path.read_text(encoding="utf-8"))
    expected = rec.get("record_sha256")
    body = {k: v for k, v in rec.items() if k != "record_sha256"}
    if sha256_text(canonical_record(body)) != expected:
        print("HOLD: record hash mismatch — possible post-draft edit")
        return 2
    if rec.get("status") != "PENDING_REVIEW":
        print("HOLD: record already terminal")
        return 2
    if args.record_hash and args.record_hash != expected:
        print("HOLD: --record-hash does not match inspected record")
        return 2
    captains = {c["id"]: c for c in load_captains()["reviewers"]}
    if args.captain not in captains:
        print("HOLD: unknown captain id")
        return 2
    if args.captain == rec.get("author") and not captains[args.captain].get("may_self_approve"):
        print("HOLD: self-approval forbidden")
        return 2
    if args.attest != "I_INSPECTED_THE_SOURCES":
        print("HOLD: attestation string required: I_INSPECTED_THE_SOURCES")
        return 2
    print("Inspected record:")
    print(json.dumps({"question": rec["question"], "claim": rec["claim"], "five_r": rec["five_r"]}, indent=2))
    outcome_map = {
        "approve": "TRAINING_APPROVE",
        "reject": "TRAINING_REJECT",
        "escalate": "TRAINING_ESCALATE",
    }
    status = outcome_map[args.outcome]
    rec["status"] = status
    rec["reviewed_at"] = utc_now()
    rec["reviewer"] = args.captain
    rec["rationale"] = args.rationale
    path.write_text(json.dumps(rec, indent=2) + "\n", encoding="utf-8")
    event = {
        "event_id": uuid.uuid4().hex,
        "record_id": rec["id"],
        "record_sha256": expected,
        "reviewer": args.captain,
        "outcome": status,
        "rationale": args.rationale,
        "source_hashes": sorted(s["sha256"] for s in rec["sources"]),
        "created_at": utc_now(),
        "teaching_only": True,
    }
    event["event_sha256"] = sha256_text(canonical_record({k: v for k, v in event.items() if k != "event_sha256"}))
    append_event(event)
    if args.outcome == "escalate":
        child = dict(rec)
        child_id = uuid.uuid4().hex[:16]
        child["id"] = child_id
        child["status"] = "PENDING_REVIEW"
        child["parent_id"] = rec["id"]
        child["author"] = args.captain
        child.pop("reviewed_at", None)
        child.pop("reviewer", None)
        child.pop("rationale", None)
        body = {k: v for k, v in child.items() if k != "record_sha256"}
        child["record_sha256"] = sha256_text(canonical_record(body))
        record_path(child_id).write_text(json.dumps(child, indent=2) + "\n", encoding="utf-8")
        print(f"ESCALATION CHILD {child_id}")
    print(status)
    print("TEACHING ONLY — does not authorise external action; do not import into wisegen-witness")
    return 0


def load_chain() -> list[dict]:
    if not CHAIN.exists():
        return []
    return [json.loads(line) for line in CHAIN.read_text(encoding="utf-8").splitlines() if line.strip()]


def cmd_check(_: argparse.Namespace) -> int:
    hold = stale_index()
    if hold:
        print(hold)
        return 2
    events = load_chain()
    errors: list[str] = []
    seen_records: dict[str, int] = {}
    for ev in events:
        body = {k: v for k, v in ev.items() if k != "event_sha256"}
        if sha256_text(canonical_record(body)) != ev.get("event_sha256"):
            errors.append(f"event hash mismatch {ev.get('event_id')}")
        rid = ev["record_id"]
        seen_records[rid] = seen_records.get(rid, 0) + 1
        path = record_path(rid)
        if not path.exists():
            errors.append(f"orphan event for missing record {rid}")
            continue
        rec = json.loads(path.read_text(encoding="utf-8"))
        if rec.get("record_sha256") != ev.get("record_sha256"):
            errors.append(f"record hash not bound for {rid}")
        if rec.get("status") == "PENDING_REVIEW":
            errors.append(f"reviewed record still pending {rid}")
    for rid, n in seen_records.items():
        if n > 1:
            errors.append(f"multiple terminal events for {rid}")
    for path in RECORDS.glob("*.json"):
        rec = json.loads(path.read_text(encoding="utf-8"))
        if rec.get("status") != "PENDING_REVIEW" and rec["id"] not in seen_records:
            errors.append(f"reviewed record missing event {rec['id']}")
    if errors:
        print("CHECK FAIL")
        for e in errors:
            print("-", e)
        return 1
    print(f"CHECK PASS — {len(events)} events; teaching fixture only")
    return 0


def cmd_evaluate(_: argparse.Namespace) -> int:
    gold_path = ROOT / "tests" / "retrieval_gold.json"
    cases = json.loads(gold_path.read_text(encoding="utf-8"))
    ok = 0
    for case in cases:
        hits = search(case["query"])
        ids = [h["source_id"] for h in hits]
        expected = case.get("expected_source")
        if expected is None:
            passed = len(hits) == 0
        else:
            passed = expected in ids[: case.get("k", 5)]
        print(("PASS" if passed else "FAIL"), case["query"], "->", ids[:3])
        ok += int(passed)
    print(f"{ok}/{len(cases)} gold cases")
    return 0 if ok == len(cases) else 1


def cmd_report(_: argparse.Namespace) -> int:
    ensure_work()
    events = load_chain()
    rows = []
    for path in sorted(RECORDS.glob("*.json")):
        rec = json.loads(path.read_text(encoding="utf-8"))
        rows.append(rec)
    html = [
        "<!doctype html><html lang='en'><meta charset='utf-8'>",
        "<title>Grounded Pilot Report</title>",
        "<body><h1>Grounded Connected Practice</h1>",
        "<p>5R Captain demonstration | Offline evidence registry</p>",
        "<small>Training-only, no authentic identity or production approval</small>",
        "<p>Retrieval is not verification. These records do not authorise external action.</p>",
        f"<p>Records: {len(rows)} · Events: {len(events)}</p>",
    ]
    for rec in rows:
        html.append(f"<article><h3>{rec['id']}</h3>")
        html.append(f"<p><b>{rec.get('status')}</b></p>")
        html.append(f"<p><b>Question:</b> {rec.get('question')}</p>")
        html.append(f"<p><b>Claim:</b> {rec.get('claim')}</p></article>")
    html.append("</body></html>")
    out = WORK / "pilot_report.html"
    out.write_text("\n".join(html), encoding="utf-8")
    print(out)
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Offline grounded pilot (teaching only)")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("index")
    q = sub.add_parser("query")
    q.add_argument("query")
    q.add_argument("--json", action="store_true")
    d = sub.add_parser("draft")
    d.add_argument("--question", required=True)
    d.add_argument("--claim", required=True)
    d.add_argument("--sources", required=True)
    d.add_argument("--role", required=True)
    d.add_argument("--responsibilities", required=True)
    d.add_argument("--results", required=True)
    d.add_argument("--requirements", required=True)
    d.add_argument("--reproducibility", required=True)
    d.add_argument("--author", default="anonymous-drafter")
    r = sub.add_parser("review")
    r.add_argument("record_id")
    r.add_argument("--captain", required=True)
    r.add_argument("--outcome", choices=["approve", "reject", "escalate"], required=True)
    r.add_argument("--rationale", required=True)
    r.add_argument("--attest", required=True)
    r.add_argument("--record-hash", dest="record_hash")
    sub.add_parser("check")
    sub.add_parser("evaluate")
    sub.add_parser("report")
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    dispatch = {
        "index": cmd_index,
        "query": cmd_query,
        "draft": cmd_draft,
        "review": cmd_review,
        "check": cmd_check,
        "evaluate": cmd_evaluate,
        "report": cmd_report,
    }
    return dispatch[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
