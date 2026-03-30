import { makeId } from "../util/ids.js";
import { assertProgressUpdate, badRequest } from "../models/schemas.js";
import { getPlanById, upsertPlan } from "../repositories/plan.repo.js";
import { getProgressByUserId, upsertProgress } from "../repositories/progress.repo.js";
import { applyProgressUpdate, suggestAdaptiveDifficulty } from "../services/progress.service.js";
import { getTaskById } from "../repositories/task-work.repo.js";
import { upsertPortfolioArtifact } from "../repositories/portfolio.repo.js";

export function updateProgress(req, res, next) {
  try {
    assertProgressUpdate(req.body);
    const { userId, planId, taskId, completed } = req.body;
    const plan = getPlanById(planId);
    if (!plan || plan.userId !== userId) throw badRequest("plan not found for user");

    plan.completionStatus = plan.completionStatus || {};
    plan.completionStatus[taskId] = completed;
    upsertPlan(plan);

    const progress =
      getProgressByUserId(userId) || {
        id: makeId("progress"),
        userId,
        behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 },
        history: []
      };

    const updated = applyProgressUpdate({ progress, taskId, completed, dateISO: new Date().toISOString() });
    upsertProgress(updated);

    // If the completed task is marked as a portfolio artifact, persist it for the portfolio dashboard.
    if (completed) {
      const task = getTaskById(taskId);
      if (task && task.ownerId === userId && task.portfolioArtifact) {
        upsertPortfolioArtifact({ userId, task });
      }
    }
    res.json({
      data: { progress: updated, adaptive: suggestAdaptiveDifficulty(updated.behaviorMetrics) },
      meta: { ts: new Date().toISOString(), version: "v1" }
    });
  } catch (err) {
    next(err);
  }
}

export function getProgress(req, res, next) {
  try {
    const userId = req.query.userId;
    if (!userId) throw badRequest("query param userId required");
    const progress =
      getProgressByUserId(userId) || {
        id: makeId("progress"),
        userId,
        behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 },
        history: []
      };
    res.json({ data: progress, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}
