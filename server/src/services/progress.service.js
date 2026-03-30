import { clamp } from "../util/scoring.js";

function isPrevDay(dateA, dateB) {
  const a = new Date(`${dateA}T00:00:00`);
  const b = new Date(`${dateB}T00:00:00`);
  const next = new Date(a);
  next.setDate(a.getDate() + 1);
  return next.toDateString() === b.toDateString();
}

function toLocalYMD(dateISO) {
  const d = new Date(dateISO);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function computeStreak(history) {
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) return 0;
  let streak = 0;
  let prev = null;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const d = sorted[i];
    if (d.completedTaskIds.length === 0) break;
    if (!prev) {
      streak = 1;
      prev = d.date;
      continue;
    }
    if (isPrevDay(d.date, prev)) {
      streak += 1;
      prev = d.date;
    } else {
      break;
    }
  }
  return streak;
}

export function computeBehaviorMetrics(history) {
  const last14 = history.slice(-14);
  const daysActive = last14.filter((d) => d.completedTaskIds.length > 0).length;
  const completionRate = daysActive / Math.max(1, last14.length);
  const streak = computeStreak(history);
  const consistencyScore = Math.round(100 * clamp(0.55 * completionRate + 0.45 * clamp(streak / 10, 0, 1), 0, 1));
  return { completionRate, streak, consistencyScore };
}

export function applyProgressUpdate({ progress, taskId, completed, dateISO }) {
  const date = toLocalYMD(dateISO);
  const history = progress.history || [];
  let day = history.find((h) => h.date === date);
  if (!day) {
    day = { date, completedTaskIds: [] };
    history.push(day);
  }

  const set = new Set(day.completedTaskIds);
  if (completed) set.add(taskId);
  else set.delete(taskId);
  day.completedTaskIds = [...set];

  progress.history = history.sort((a, b) => a.date.localeCompare(b.date));
  progress.behaviorMetrics = computeBehaviorMetrics(progress.history);
  return progress;
}

export function suggestAdaptiveDifficulty(behaviorMetrics) {
  const cr = behaviorMetrics?.completionRate ?? 0.5;
  if (cr >= 0.75) return { targetDifficulty: 4, note: "You’re consistent—try harder tasks." };
  if (cr >= 0.55) return { targetDifficulty: 3, note: "Keep steady—maintain current difficulty." };
  return { targetDifficulty: 2, note: "Reduce difficulty and focus on consistency." };
}
