/** Shared Connected Practice Gate rules (Implementation Truth + Captain decision). */

export const CAPACITY = 25;

export function reconcile(scenario) {
  const priorWeek = scenario.channels.reduce((s, c) => s + c.priorWeek, 0);
  const briefing = scenario.channels.reduce((s, c) => s + c.briefing, 0);
  const ledger = scenario.channels.reduce((s, c) => s + c.ledger, 0);
  const mismatchedChannels = scenario.channels
    .filter((c) => c.briefing !== c.ledger)
    .map((c) => c.name);
  const growthPercent =
    priorWeek === 0 ? 0 : Number((((ledger - priorWeek) / priorWeek) * 100).toFixed(1));
  const matchingEditions = scenario.briefingEdition === scenario.ledgerEdition;
  const balanced = mismatchedChannels.length === 0;
  return {
    summary: `${briefing} briefing units vs ${ledger} ledger units (${priorWeek} prior week). Editions ${
      matchingEditions ? "match" : "differ"
    }${
      mismatchedChannels.length
        ? "; differences in " + mismatchedChannels.join(", ")
        : "; all channels match"
    }. Ledger volume changed ${growthPercent}% week over week.`,
    totals: { priorWeek, briefing, ledger },
    growthPercent,
    matchingEditions,
    balanced,
    mismatchedChannels,
    capacityThresholdPercent: CAPACITY,
    capacityReviewRequired: Math.abs(growthPercent) >= CAPACITY,
  };
}

export function decide({ checks, decision, attested, owner, rationale, question, scenario }) {
  if (!attested) {
    return {
      ok: false,
      code: "blocked",
      label: "Blocked — attestation required",
      reason: "Captain Gate requires explicit attestation before any decision.",
    };
  }
  if (!checks?.matchingEditions) {
    return {
      ok: false,
      code: "blocked",
      label: "Blocked — edition mismatch",
      reason: "Source editions must match before Advance.",
    };
  }
  if (decision === "advance" && !checks.balanced) {
    return {
      ok: false,
      code: "blocked",
      label: "Advance blocked",
      reason:
        "Advance is blocked while editions or channels disagree. Choose Hold or Escalate.",
    };
  }
  if (!["advance", "hold", "escalate"].includes(decision)) {
    return {
      ok: false,
      code: "blocked",
      label: "Blocked — choose a decision",
      reason: "Decision must be advance, hold, or escalate.",
    };
  }
  const labels = {
    advance: "Advance to internal review",
    hold: "Hold for correction",
    escalate: "Escalate for review",
  };
  const nextAction = {
    advance:
      "Practice owner: place the exact reviewed edition in the internal queue. Assigned reviewer: record the outcome and reopen if source evidence changes.",
    hold:
      "Data owner: reconcile the corrected ledger and regenerate the briefing. Practice owner: rerun checks on the new edition before advancing.",
    escalate:
      "Named reviewer: inspect the conflicting channels and capacity trigger; return a Hold or Advance with rationale.",
  };
  const record = {
    schemaVersion: 1,
    runId: `HUB-${scenario.key.toUpperCase()}-${Date.now()}`,
    revision: 1,
    synthetic: true,
    workflow: {
      shell: "connected-practice-local-n8n",
      nodes: ["frame", "reconcile", "verify", "decide"],
      runtime: "local",
    },
    scenario: { key: scenario.key, name: scenario.name },
    brief: { question, audience: "Internal review" },
    source: {
      briefingEdition: scenario.briefingEdition,
      ledgerEdition: scenario.ledgerEdition,
      units: "Units sold",
      channels: scenario.channels,
    },
    executedChecks: checks,
    humanReview: { owner: owner || "Practice owner", attested: true },
    decision: {
      code: decision,
      label: labels[decision],
      rationale:
        rationale ||
        (decision === "hold"
          ? "Route the case to the role named in the check results."
          : "Evidence reviewed by the named decision owner."),
    },
    nextAction: nextAction[decision],
    unknowns: ["External follow-up outcome is pending with the assigned human."],
    executionStatus: {
      reconciliation: "executed_locally",
      externalFollowUp: "pending",
      aiDraft: "not_executed_by_workbench",
      n8nSideEffects: "disabled_in_shipped_workflow",
    },
  };
  return { ok: true, code: decision, label: labels[decision], record };
}
