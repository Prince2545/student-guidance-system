import { makeId } from "../util/ids.js";
import { assertUserProfile, badRequest } from "../models/schemas.js";
import { upsertUser, getUserById } from "../repositories/user.repo.js";
import { listTasks } from "../repositories/task.repo.js";
import { upsertPlan } from "../repositories/plan.repo.js";
import { getProgressByUserId, upsertProgress } from "../repositories/progress.repo.js";
import { buildDailyPlan, buildWeeklyPlan, suggestProjects } from "../services/recommendation.service.js";

export function generatePlan(req, res, next) {
  try {
    const user = req.body?.user;
    if (!user) throw badRequest("Body must include { user: UserProfile }");
    user.behaviorMetrics = user.behaviorMetrics || { completionRate: 0.5, streak: 0, consistencyScore: 50 };
    assertUserProfile(user);
    upsertUser(user);

    const tasks = listTasks();
    const progress =
      getProgressByUserId(user.id) || {
        id: makeId("progress"),
        userId: user.id,
        behaviorMetrics: user.behaviorMetrics,
        history: []
      };
    upsertProgress(progress);

    const recent = (progress.history || []).slice(-2).flatMap((h) => h.completedTaskIds || []);
    const daily = buildDailyPlan({ user, tasks, behavior: progress.behaviorMetrics, recentTaskIds: recent });
    const weekly = buildWeeklyPlan({ user, tasks, behavior: progress.behaviorMetrics, recentTaskIds: recent });
    const projects = suggestProjects({ user });

    const start = new Date().toISOString().slice(0, 10);
    const plan = {
      id: makeId("plan"),
      userId: user.id,
      dateRange: { start, end: start },
      tasks: daily.tasks.map((t) => t.id),
      completionStatus: Object.fromEntries(daily.tasks.map((t) => [t.id, false]))
    };
    upsertPlan(plan);

    res.json({
      data: { user: getUserById(user.id), daily: { minutesUsed: daily.used, tasks: daily.tasks }, weekly, projects, plan },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  } catch (err) {
    next(err);
  }
}
