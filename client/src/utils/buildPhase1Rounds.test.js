import { describe, it, expect } from "vitest";
import { buildPhase1Rounds } from "./buildPhase1Rounds.js";

describe("buildPhase1Rounds", () => {
  it("uses each pool item exactly once when 28 = 7×4 with no duplicate tag per round", () => {
    const pool = Array.from({ length: 28 }, (_, i) => ({ tag: `t${i}` }));
    const rng = () => 0.5;
    const rounds = buildPhase1Rounds(pool, 7, 4, rng);
    expect(rounds.length).toBe(7);
    const seen = new Set();
    for (const r of rounds) {
      expect(r.length).toBe(4);
      const inRound = new Set();
      for (const o of r) {
        expect(inRound.has(o.tag)).toBe(false);
        inRound.add(o.tag);
        expect(seen.has(o.tag)).toBe(false);
        seen.add(o.tag);
      }
    }
    expect(seen.size).toBe(28);
  });
});
