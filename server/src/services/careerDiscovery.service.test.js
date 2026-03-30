import test from "node:test";
import assert from "node:assert/strict";
import { scoreCareerTest } from "./careerDiscovery.service.js";

test("phase1-only run renormalizes weights to phase1 (phase2/3 skipped)", () => {
  const sevenDoctorPicks = Array.from({ length: 7 }, () => ({
    roleTag: "doctor",
    careerId: "doctor",
    scoringTag: "healthcare",
    interestTags: ["people", "science", "service"]
  }));
  const out = scoreCareerTest({
    phase1ImageSelections: sevenDoctorPicks,
    phase2Responses: [],
    phase3Responses: [],
    skipped: { phase2: true, phase3: true }
  });
  assert.equal(out.ranked[0].careerId, "doctor");
  const w = out.ranked[0].signalBreakdown.weightsUsed;
  assert.ok(Math.abs(w.w1 + w.w2 + w.w3 - 1) < 1e-9);
  assert.ok(w.w1 > 0.99);
  assert.equal(w.w2, 0);
  assert.equal(w.w3, 0);
});

test("legacy string phase1 selections still produce ranked results", () => {
  const out = scoreCareerTest({
    phase1ImageSelections: ["engineering", "design", "healthcare", "research", "media", "business", "agriculture"],
    phase2Responses: [],
    phase3Responses: [],
    skipped: { phase2: true, phase3: true }
  });
  assert.equal(out.ranked.length, 3);
  assert.ok(out.ranked.every((r) => r.careerId));
});

test("deterministic tie-break sorts by careerId when confidence ties", () => {
  const minimal = [{ roleTag: null, careerId: null, scoringTag: "general", interestTags: [] }];
  const out = scoreCareerTest({
    phase1ImageSelections: minimal,
    phase2Responses: [],
    phase3Responses: [],
    skipped: { phase2: true, phase3: true }
  });
  const scores = out.ranked.map((r) => r.confidence);
  const sorted = [...out.ranked].sort((a, b) => b.confidence - a.confidence || (a.careerId < b.careerId ? -1 : 1));
  assert.deepEqual(
    out.ranked.map((r) => r.careerId),
    sorted.map((r) => r.careerId)
  );
  assert.ok(scores[0] <= scores[1] || out.ranked[0].careerId < out.ranked[1].careerId);
});

test("phase2 and phase3 contribute when not skipped", () => {
  const out = scoreCareerTest({
    phase1ImageSelections: ["engineering"],
    phase2Responses: [
      {
        questionId: "q1",
        freeText: "I love programming machines and data analysis.",
        selectedOptionTraits: { machines: 3, analysis: 2 }
      }
    ],
    phase3Responses: [
      {
        scenarioId: "s1",
        traitsHint: { structure: 1 },
        text: "I would plan milestones organize tasks and validate with experiments repeatedly."
      }
    ],
    skipped: { phase2: false, phase3: false }
  });
  const w = out.ranked[0].signalBreakdown.weightsUsed;
  assert.ok(Math.abs(w.w1 + w.w2 + w.w3 - 1) < 1e-9);
  assert.ok(w.w1 > 0 && w.w2 > 0 && w.w3 > 0);
  assert.equal(out.ranked[0].signalBreakdown.phase2SignalUsed, true);
  assert.equal(out.ranked[0].signalBreakdown.phase3SignalUsed, true);
});
