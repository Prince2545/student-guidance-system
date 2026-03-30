import { makeId } from "../util/ids.js";
import { getProjectById } from "../repositories/project-work.repo.js";
import { deleteTask, getTaskById, listTasksByOwner, listTasksByProject, upsertTask } from "../repositories/task-work.repo.js";
import { badRequest } from "../models/schemas.js";
import { listPlansByUser } from "../repositories/plan.repo.js";
import { getProgressByUserId, upsertProgress } from "../repositories/progress.repo.js";
import { computeBehaviorMetrics } from "../services/progress.service.js";

function toLocalYMD(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ensureMissedDaysInProgress({ userId, lastCompletedYMD, todayYMD }) {
  if (!lastCompletedYMD) return;
  if (!(todayYMD > lastCompletedYMD)) return;

  const progress =
    getProgressByUserId(userId) || {
      id: makeId("progress"),
      userId,
      behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 },
      history: []
    };

  const history = Array.isArray(progress.history) ? progress.history : [];
  const existingDates = new Set(history.map((h) => h.date));

  const start = new Date(`${lastCompletedYMD}T00:00:00`);
  // Missed days exclude `today`.
  const endExclusive = new Date(`${todayYMD}T00:00:00`);
  start.setDate(start.getDate() + 1);

  for (let cur = start; cur < endExclusive; cur.setDate(cur.getDate() + 1)) {
    const ymd = toLocalYMD(cur);
    if (!existingDates.has(ymd)) {
      history.push({ date: ymd, completedTaskIds: [] });
      existingDates.add(ymd);
    }
  }

  // Only update if we actually changed history.
  history.sort((a, b) => a.date.localeCompare(b.date));
  progress.history = history;
  progress.behaviorMetrics = computeBehaviorMetrics(history);
  upsertProgress(progress);
}

function ensureOwnership(projectId, userId) {
  const project = getProjectById(projectId);
  return project && project.ownerId === userId;
}

export function listMyTasks(req, res) {
  const userId = req.auth.sub;
  const tasks = listTasksByOwner(userId);
  try {
    const now = new Date().toISOString();
    const today = toLocalYMD(new Date());
    const plans = Array.isArray(listPlansByUser(userId)) ? listPlansByUser(userId) : [];

    for (const plan of plans) {
      if (!plan?.meta || plan.meta.generatedFrom !== "career") continue;
      const planTaskIds = Array.isArray(plan.tasks) ? plan.tasks : [];
      if (planTaskIds.length === 0) continue;

      const planTasks = tasks.filter((t) => planTaskIds.includes(t.id));
      const pending = planTasks.filter((t) => t.status !== "completed");
      if (pending.length === 0) continue;

      const unlockedPending = pending.filter((t) => Boolean(t.isUnlocked));
      const nextCandidate = pending
        .slice()
        .sort((a, b) => Number(a.sequenceIndex ?? 0) - Number(b.sequenceIndex ?? 0))[0];

      // Enforce: only one active task at a time.
      if (unlockedPending.length > 1) {
        for (const t of pending) {
          const shouldUnlock = nextCandidate && t.id === nextCandidate.id;
          if (Boolean(t.isUnlocked) !== shouldUnlock) upsertTask({ ...t, isUnlocked: shouldUnlock, updatedAt: now });
        }
      }

      const lastTaskCompletedDate = plan?.meta?.sequence?.lastTaskCompletedDate || null;
      const shouldUnlockNext = !lastTaskCompletedDate || today > lastTaskCompletedDate;

      const hasUnlocked = pending.some((t) => Boolean(t.isUnlocked));
      if (!hasUnlocked && shouldUnlockNext) {
        // If the user missed calendar days between the last completion and today,
        // insert empty history entries so streak logic resets correctly.
        ensureMissedDaysInProgress({
          userId,
          lastCompletedYMD: lastTaskCompletedDate,
          todayYMD: today
        });
        // Unlock exactly one pending task: the earliest by sequenceIndex.
        if (nextCandidate) {
          for (const t of pending) {
            const shouldUnlock = t.id === nextCandidate.id;
            if (Boolean(t.isUnlocked) !== shouldUnlock) upsertTask({ ...t, isUnlocked: shouldUnlock, updatedAt: now });
          }
        }
      }
    }
  } catch {
    // Best-effort unlock; never break task listing.
  }

  const updatedTasks = listTasksByOwner(userId);
  res.json({ data: updatedTasks, meta: { ts: new Date().toISOString(), version: "v1" } });
}

export function listProjectTasks(req, res, next) {
  try {
    if (!ensureOwnership(req.params.projectId, req.auth.sub)) {
      const e = new Error("Project not found");
      e.status = 404;
      throw e;
    }
    res.json({ data: listTasksByProject(req.params.projectId), meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function createTask(req, res, next) {
  try {
    const projectId = req.params.projectId || req.body?.projectId;
    if (!ensureOwnership(projectId, req.auth.sub)) {
      const e = new Error("Project not found");
      e.status = 404;
      throw e;
    }
    const now = new Date().toISOString();
    const task = {
      id: makeId("task"),
      projectId,
      ownerId: req.auth.sub,
      title: req.body?.title || "Untitled task",
      description: req.body?.description || "",
      category: req.body?.category || "general",
      status: req.body?.status || "pending",
      priority: req.body?.priority || "medium",
      estimatedTime: Number(req.body?.estimatedTime || 30),
      notes: req.body?.notes || "",
      attachments: req.body?.attachments || [],
      // Optional career-discovery/task-metadata fields
      steps: Array.isArray(req.body?.steps) ? req.body.steps : [],
      materialsRequired: Array.isArray(req.body?.materialsRequired) ? req.body.materialsRequired : [],
      scope: req.body?.scope || "daily",
      source: req.body?.source || "manual",
      careerId: req.body?.careerId || null,
      portfolioArtifact: Boolean(req.body?.portfolioArtifact),
      subjectStream: req.body?.subjectStream || null,
      grade: req.body?.grade ? Number(req.body.grade) : null,
      difficulty: req.body?.difficulty ? Number(req.body.difficulty) : null,
      testRunId: req.body?.testRunId || null,
      completedAt: req.body?.completedAt || null,
      createdAt: now,
      updatedAt: now
    };
    upsertTask(task);
    res.json({ data: task, meta: { ts: now, version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function updateTask(req, res, next) {
  try {
    const task = getTaskById(req.params.taskId);
    if (!task || task.ownerId !== req.auth.sub) {
      const e = new Error("Task not found");
      e.status = 404;
      throw e;
    }
    const nextTask = { ...task, ...req.body, updatedAt: new Date().toISOString() };
    upsertTask(nextTask);
    res.json({ data: nextTask, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function removeTask(req, res) {
  deleteTask(req.params.taskId);
  res.json({ data: { ok: true }, meta: { ts: new Date().toISOString(), version: "v1" } });
}

export function addAttachment(req, res, next) {
  try {
    const task = getTaskById(req.params.taskId);
    if (!task || task.ownerId !== req.auth.sub) {
      const e = new Error("Task not found");
      e.status = 404;
      throw e;
    }
    const attachment = {
      id: makeId("att"),
      name: req.body?.name || req.body?.url || "resource",
      url: req.body?.url,
      type: req.body?.type || "link",
      createdAt: new Date().toISOString()
    };
    const nextTask = { ...task, attachments: [...(task.attachments || []), attachment], updatedAt: new Date().toISOString() };
    upsertTask(nextTask);
    res.json({ data: nextTask, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function uploadAttachment(req, res, next) {
  try {
    const task = getTaskById(req.params.taskId);
    if (!task || task.ownerId !== req.auth.sub) {
      const e = new Error("Task not found");
      e.status = 404;
      throw e;
    }

    if (!req.file) throw badRequest("file is required");

    // url is absolute so frontend can render it immediately from /uploads.
    const proto = req.protocol || "http";
    const host = req.get("host");
    const url = `${proto}://${host}/uploads/${req.file.filename}`;

    const attachment = {
      id: makeId("att"),
      name: req.body?.name || req.file.originalname || "uploaded-file",
      url,
      type: req.body?.type || "file",
      createdAt: new Date().toISOString(),
    };

    const nextTask = {
      ...task,
      attachments: [...(task.attachments || []), attachment],
      updatedAt: new Date().toISOString(),
    };
    upsertTask(nextTask);
    res.json({ data: nextTask, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}
