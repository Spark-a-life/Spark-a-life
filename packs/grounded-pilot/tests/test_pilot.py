import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PILOT = ROOT / "pilot.py"


def run(*args: str, cwd: Path | None = None) -> subprocess.CompletedProcess:
    return subprocess.run(
        [sys.executable, "-I", str(PILOT), *args],
        cwd=cwd or ROOT,
        capture_output=True,
        text=True,
    )


class PilotTests(unittest.TestCase):
    def test_index_evaluate_and_abstain(self):
        r = run("index")
        self.assertEqual(r.returncode, 0, r.stderr)
        r = run("evaluate")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        r = run("query", "refund policy for enterprise clients")
        self.assertEqual(r.returncode, 0)
        self.assertIn("ABSTAIN", r.stdout)

    def test_draft_review_check(self):
        run("index")
        r = run(
            "draft",
            "--question",
            "Can an AI set approved=true and automatically deliver to a recipient?",
            "--claim",
            "An AI-produced approval flag is insufficient for recipient-facing release.",
            "--sources",
            "n8n_training,five_r",
            "--role",
            "Training-only candidate practising bounded review",
            "--responsibilities",
            "Inspect source passages and challenge misleading approval flags",
            "--results",
            "Produce a documented training disposition with evidence",
            "--requirements",
            "Approved source versions, acceptance criteria, and an explicit human judgement",
            "--reproducibility",
            "A second training reviewer checks identical source versions and criteria",
            "--author",
            "drafter-a",
        )
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        rid = None
        for line in r.stdout.splitlines():
            if line.startswith("DRAFT "):
                rid = line.split()[1]
        self.assertIsNotNone(rid)
        rec = json.loads((ROOT / "work" / "records" / f"{rid}.json").read_text(encoding="utf-8"))
        r = run(
            "review",
            rid,
            "--captain",
            "demo-captain",
            "--outcome",
            "approve",
            "--rationale",
            "I inspected the approval boundary and 5R charter passages for this teaching case.",
            "--attest",
            "I_INSPECTED_THE_SOURCES",
            "--record-hash",
            rec["record_sha256"],
        )
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("TRAINING_APPROVE", r.stdout)
        r = run("check")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
