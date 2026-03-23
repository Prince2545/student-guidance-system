import { clamp, tagOverlapScore } from "../util/scoring.js";
import { fitTasksToTime } from "../util/timefit.js";

function goalCategoryWeights(goal) {
  if (goal === "college") return { academic: 2.5, skill: 1.2, career: 1.0, habits: 1.5 };
  if (goal === "job") return { academic: 1.2, skill: 2.5, career: 1.6, habits: 1.4 };
  if (goal === "entrepreneurship") return { academic: 1.0, skill: 2.0, career: 2.5, habits: 1.4 };
  return { academic: 1.2, skill: 1.6, career: 2.3, habits: 1.4 };
}

function gradeDifficultyWeight(grade, taskDifficulty) {
  const target = grade === 10 ? 2 : grade === 11 ? 3 : 4;
  const dist = Math.abs(taskDifficulty - target);
  return dist === 0 ? 1.2 : dist === 1 ? 1.0 : 0.8;
}

function difficultyProximityWeight(diff, target) {
  const dist = Math.abs(diff - target);
  return dist === 0 ? 1.4 : dist === 1 ? 1.1 : dist === 2 ? 0.9 : 0.7;
}

function adaptiveDifficultyTarget(completionRate) {
  const targetDifficulty = completionRate >= 0.75 ? 4 : completionRate >= 0.55 ? 3 : 2;
  return { targetDifficulty };
}

function diversify(ranked, { perCategoryCap = 2, maxTasks = 10 }) {
  const count = new Map();
  const out = [];
  for (const t of ranked) {
    const c = count.get(t.category) || 0;
    if (c >= perCategoryCap) continue;
    out.push(t);
    count.set(t.category, c + 1);
    if (out.length >= maxTasks) break;
  }
  return out;
}

export function rankTasks({ user, tasks, behavior, recentTaskIds = [] }) {
  const base = tasks.filter((t) => {
    const overlap = tagOverlapScore(t.tags, user.interests);
    return overlap > 0 || t.category === "habits";
  });

  const goalWeights = goalCategoryWeights(user.goal);
  const completionRate = behavior?.completionRate ?? 0.5;
  const adaptive = adaptiveDifficultyTarget(completionRate);

  const scored = base
    .map((t) => {
      const overlap = tagOverlapScore(t.tags, user.interests);
      const goalW = goalWeights[t.category] ?? 1;
      const gradeW = gradeDifficultyWeight(user.grade, t.difficulty);
      const diffW = difficultyProximityWeight(t.difficulty, adaptive.targetDifficulty);
      const recencyPenalty = recentTaskIds.includes(t.id) ? 0.75 : 1;
      const score = (40 * overlap + 25 * goalW + 20 * diffW + 15 * gradeW) * recencyPenalty;
      return { task: t, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.map((x) => x.task);
}

export function buildDailyPlan({ user, tasks, behavior, recentTaskIds }) {
  const ranked = rankTasks({ user, tasks, behavior, recentTaskIds });
  const diversified = diversify(ranked, { perCategoryCap: 2, maxTasks: 10 });
  const { picked, used } = fitTasksToTime(diversified, user.availableTimePerDay);

  if (picked.length === 0) {
    const quick = ranked.find((t) => t.category === "habits" && t.estimatedTime <= user.availableTimePerDay);
    if (quick) return { tasks: [quick], used: quick.estimatedTime };
  }
  return { tasks: picked, used };
}

export function buildWeeklyPlan({ user, tasks, behavior, recentTaskIds }) {
  const days = clamp(user.preferredDays, 1, 7);
  const week = [];
  let rollingRecent = [...recentTaskIds];
  for (let i = 0; i < days; i += 1) {
    const dayPlan = buildDailyPlan({ user, tasks, behavior, recentTaskIds: rollingRecent.slice(-12) });
    week.push({ dayIndex: i, tasks: dayPlan.tasks.map((t) => t.id), usedMinutes: dayPlan.used });
    rollingRecent = [...rollingRecent, ...dayPlan.tasks.map((t) => t.id)];
  }
  return week;
}

export function suggestProjects({ user }) {
  const themes = user.interests.slice(0, 3);
  const goal = user.goal;
  const base = [
    {
      id: "proj_portfolio",
      title: "Portfolio Starter",
      deliverable: "1-page portfolio + resume",
      tags: ["career", "writing"]
    },
    {
      id: "proj_study_system",
      title: "Personal Study System",
      deliverable: "Notes + revision plan",
      tags: ["academic", "habits"]
    }
  ];

  const themed = themes.map((t, idx) => ({
    id: `proj_${t}_${idx}`,
    title:
      t === "coding"
        ? "Build a Small Web App"
        : t === "design"
          ? "Create 5 UI Screens"
          : t === "business"
            ? "Validate an Idea (Survey)"
            : `Mini Project in ${t}`,
    deliverable:
      t === "coding"
        ? "Deployed link or screenshots"
        : t === "design"
          ? "Figma file/screenshots"
          : t === "business"
            ? "Insights report"
            : "Shareable output",
    tags: [t, goal]
  }));

  return [...themed, ...base]
    .map((p) => ({
      ...p,
      score: 10 * tagOverlapScore(p.tags, user.interests) + (p.tags.includes(goal) ? 5 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
