export function tagOverlapScore(taskTags, userInterests) {
  const t = new Set((taskTags || []).map((x) => x.toLowerCase()));
  const u = new Set((userInterests || []).map((x) => x.toLowerCase()));
  let hit = 0;
  for (const x of u) {
    if (t.has(x)) hit += 1;
  }
  return hit / Math.max(1, u.size);
}

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
