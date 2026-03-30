/** Invariant: ideally pool.length === phase1Total * optionsPerRound (e.g. 28 = 7×4). */

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * @param {object[]} pool Phase 1 option objects (must include unique `tag` per item).
 * @param {number} phase1Total number of questions
 * @param {number} optionsPerRound options per question (e.g. 4)
 * @param {() => number} rng random in [0,1)
 */
export function buildPhase1Rounds(pool, phase1Total, optionsPerRound, rng) {
  const need = phase1Total * optionsPerRound;
  const shuffled = shuffle([...pool], rng);

  if (pool.length === need) {
    const rounds = [];
    for (let i = 0; i < phase1Total; i += 1) {
      rounds.push(shuffled.slice(i * optionsPerRound, (i + 1) * optionsPerRound));
    }
    return rounds;
  }

  // Fallback when counts diverge: cycle shuffled pool; never repeat same `tag` within a round.
  const second = shuffle([...pool], rng);
  const rounds = [];
  let cursor = 0;
  for (let r = 0; r < phase1Total; r += 1) {
    const used = new Set();
    const round = [];
    let guard = 0;
    while (round.length < optionsPerRound && guard < need * 8) {
      guard += 1;
      const primary = shuffled[cursor % shuffled.length];
      const alt = second[cursor % second.length];
      cursor += 1;
      const item = !used.has(primary.tag) ? primary : !used.has(alt.tag) ? alt : null;
      if (!item || used.has(item.tag)) continue;
      used.add(item.tag);
      round.push(item);
    }
    rounds.push(round);
  }
  return rounds;
}
