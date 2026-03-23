export function fitTasksToTime(rankedTasks, minutes) {
  const picked = [];
  let used = 0;
  for (const t of rankedTasks) {
    if (used + t.estimatedTime <= minutes) {
      picked.push(t);
      used += t.estimatedTime;
    }
  }
  return { picked, used };
}
