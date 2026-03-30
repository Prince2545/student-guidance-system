import { makeId } from "../util/ids.js";
import { badRequest } from "../models/schemas.js";
import { getCareerById } from "../data/careerLibrary.js";
import { getProgressByUserId } from "../repositories/progress.repo.js";
import { listProjectsByUser, upsertProject } from "../repositories/project-work.repo.js";
import { getTaskById, upsertTask } from "../repositories/task-work.repo.js";
import { getPlanById, upsertPlan } from "../repositories/plan.repo.js";
import { suggestAdaptiveDifficulty } from "../services/progress.service.js";
import { generateAiStructured } from "../services/aiService.js";

// Prevent concurrent "Complete" requests for the same plan.
const advanceLocks = new Map();

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function difficultyToPriority(difficulty) {
  const d = Number(difficulty) || 2;
  if (d <= 2) return "low";
  if (d === 3) return "medium";
  return "high";
}

function ensureUserProject(userId) {
  const existing = listProjectsByUser(userId);
  if (existing && existing.length > 0) return existing[0];

  const now = new Date().toISOString();
  const created = upsertProject({
    id: makeId("proj"),
    ownerId: userId,
    title: "Career Discovery Workspace",
    description: "Generated for career exploration tasks",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
  return created;
}

function scopeCategory(scope, portfolioArtifact) {
  if (portfolioArtifact) return "career";
  if (scope === "weekly") return "academic";
  if (scope === "daily") return "skill";
  return "skill";
}

function tierForIndex(i) {
  if (i <= 6) return { tier: "beginner", difficulty: 2 };
  if (i <= 13) return { tier: "intermediate", difficulty: 3 };
  return { tier: "advanced", difficulty: 4 };
}

function buildStepsByTier({ tier, templates }) {
  const dailyTpl = templates.find((t) => t.scope === "daily") || templates[0] || {};
  const weeklyTpl = templates.find((t) => t.scope === "weekly") || templates[0] || {};
  const monthlyTpl = templates.find((t) => t.scope === "monthly") || templates[0] || {};
  const daily = Array.isArray(dailyTpl.steps) ? dailyTpl.steps : [];
  const weekly = Array.isArray(weeklyTpl.steps) ? weeklyTpl.steps : [];
  const monthly = Array.isArray(monthlyTpl.steps) ? monthlyTpl.steps : [];

  if (tier === "beginner") return [...daily.slice(0, 4)];
  if (tier === "intermediate") return [...daily.slice(0, 3), ...weekly.slice(0, 3)];
  return [...weekly.slice(0, 4), ...monthly.slice(0, 2)];
}

function buildTaskAtIndex({
  idx,
  career,
  templates,
  projectId,
  userId,
  grade,
  availableTimePerDay,
  subjectStream,
  testRunId,
  targetDifficulty,
  now,
  startDate,
  isUnlocked = false,
  aiTask = null
}) {
  const { tier, difficulty: tierDifficulty } = tierForIndex(idx);
  let adjustedDifficulty = tierDifficulty;
  if (targetDifficulty <= 2 && adjustedDifficulty > 2) adjustedDifficulty -= 1;
  if (targetDifficulty >= 4 && adjustedDifficulty < 4) adjustedDifficulty += 1;
  adjustedDifficulty = clamp(adjustedDifficulty, 1, 4);

  const scheduled = new Date(startDate);
  scheduled.setDate(scheduled.getDate() + idx);
  const scheduledDate = scheduled.toISOString().slice(0, 10);
  const portfolioArtifact = idx >= 19;
  const scope = "daily";
  const estimatedTime = clamp(
    Math.round(availableTimePerDay * (tier === "beginner" ? 0.55 : tier === "intermediate" ? 0.75 : 0.95)),
    10,
    availableTimePerDay + 30
  );
  const steps = buildStepsByTier({ tier, templates });
  const aiTitle = String(aiTask?.title || "").trim();
  const aiDescription = String(aiTask?.description || "").trim();
  const aiResources = Array.isArray(aiTask?.resources) ? aiTask.resources.filter((r) => typeof r === "string") : [];
  const aiExpectedOutput = String(aiTask?.expected_output || "").trim();

  return {
    id: makeId("task"),
    projectId,
    ownerId: userId,
    title: aiTitle || `${tier === "beginner" ? "Beginner" : tier === "intermediate" ? "Intermediate" : "Advanced"} Mission ${idx + 1}: ${career.name}`,
    description: aiDescription || `${career.name} guidance mission (${tier}). Keep it practical and output-focused.`,
    why:
      tier === "beginner"
        ? `Build a strong base for ${career.name}.`
        : tier === "intermediate"
          ? `Turn your skills into consistent outcomes in ${career.name}.`
          : `Produce portfolio-level work that demonstrates ${career.name} readiness.`,
    materialsRequired: aiResources.length ? aiResources.slice(0, 5) : ["Notebook or docs file", "Internet connection", "One tool relevant to the task"],
    expectedOutcome: aiExpectedOutput || (tier === "beginner"
      ? "A clear mini-output with reflection."
      : tier === "intermediate"
        ? "A stronger draft with measurable improvements."
        : "A portfolio-ready artifact with explanation and reflection."),
    category: scopeCategory(scope, portfolioArtifact),
    status: "pending",
    priority: difficultyToPriority(adjustedDifficulty),
    estimatedTime,
    notes: "",
    attachments: [],
    steps,
    scope,
    sequenceIndex: idx,
    isUnlocked: Boolean(isUnlocked),
    scheduledDate,
    source: "career",
    careerId: career.id,
    portfolioArtifact,
    subjectStream: subjectStream || career.subjectStream || "General",
    grade: Number(grade),
    difficulty: adjustedDifficulty,
    difficultyTier: tier,
    testRunId: testRunId || null,
    createdAt: now,
    updatedAt: now
  };
}

export async function generateCareerTasks(req, res, next) {
  try {
    const body = req.body || {};
    const userId = req.auth.sub;

    const { careerId, grade, availableTimePerDay, subjectStream, testRunId } = body;
    if (!careerId || typeof careerId !== "string") throw badRequest("careerId required");
    if (![10, 11, 12].includes(Number(grade))) throw badRequest("grade must be 10/11/12");
    if (typeof availableTimePerDay !== "number" || availableTimePerDay < 15)
      throw badRequest("availableTimePerDay must be number >= 15");

    const career = getCareerById(careerId);
    if (!career) throw badRequest("career not found");

    const project = ensureUserProject(userId);
    const progress = getProgressByUserId(userId);
    const adaptive = suggestAdaptiveDifficulty(progress?.behaviorMetrics);
    const targetDifficulty = adaptive?.targetDifficulty ?? 3;

    const templates = Array.isArray(career.exampleTasks) ? career.exampleTasks : [];
    if (templates.length === 0) throw badRequest("career.exampleTasks missing");
    const now = new Date().toISOString();
    const start = new Date().toISOString().slice(0, 10);
    const TASKS_COUNT = 21;
    const baseStart = new Date(`${start}T00:00:00.000Z`);
    const endDate = new Date(baseStart);
    endDate.setDate(endDate.getDate() + (TASKS_COUNT - 1));
    let aiRoadmap = [];
    const aiOut = req?.body?.disableAi
      ? { data: null }
      : await generateAiStructured("generate-tasks", {
        career: career.name,
        user_data: { grade: Number(grade), availableTimePerDay: Number(availableTimePerDay), subjectStream },
        task_data: {},
        progress_data: { targetDifficulty }
      }).catch(() => ({ data: null }));
    if (Array.isArray(aiOut?.data?.tasks)) aiRoadmap = aiOut.data.tasks;

    const firstTask = buildTaskAtIndex({
      idx: 0,
      career,
      templates,
      projectId: project.id,
      userId,
      grade,
      availableTimePerDay: Number(availableTimePerDay),
      subjectStream,
      testRunId,
      targetDifficulty,
      now,
      startDate: baseStart,
      isUnlocked: true,
      aiTask: aiRoadmap[0] || null
    });
    upsertTask(firstTask);

    const planId = makeId("plan");
    const completionStatus = { [firstTask.id]: false };

    const plan = {
      id: planId,
      userId,
      dateRange: { start, end: endDate.toISOString().slice(0, 10) },
      tasks: [firstTask.id],
      completionStatus,
      meta: {
        generatedFrom: "career",
        careerId: career.id,
        subjectStream: subjectStream || career.subjectStream,
        adaptive: { targetDifficulty },
        generator: {
          grade: Number(grade),
          availableTimePerDay: Number(availableTimePerDay),
          testRunId: testRunId || null,
          aiRoadmap
        },
        sequence: { count: TASKS_COUNT, nextIndex: 1, lastTaskCompletedDate: null }
      },
    };
    upsertPlan(plan);

    res.json({
      data: {
        projectId: project.id,
        plan,
        tasks: [firstTask],
        career: {
          id: career.id,
          name: career.name,
          subjectStream: subjectStream || career.subjectStream,
        },
      },
      meta: { ts: now, version: "v1" },
    });
  } catch (err) {
    next(err);
  }
}

export function advanceCareerTasks(req, res, next) {
  let lockKey = null;
  try {
    const body = req.body || {};
    const userId = req.auth.sub;
    const { planId, completedTaskId } = body;

    if (!planId || typeof planId !== "string") throw badRequest("planId required");
    if (!completedTaskId || typeof completedTaskId !== "string") throw badRequest("completedTaskId required");

    lockKey = planId;
    if (advanceLocks.get(lockKey)) throw badRequest("Another completion is in progress. Please retry in a moment.");
    advanceLocks.set(lockKey, true);

    const plan = getPlanById(planId);
    if (!plan || plan.userId !== userId) throw badRequest("plan not found for user");

    const completedTask = getTaskById(completedTaskId);
    if (!completedTask || completedTask.ownerId !== userId) throw badRequest("completedTaskId not found for user");
    if (!Array.isArray(plan.tasks) || !plan.tasks.includes(completedTaskId)) throw badRequest("completedTaskId not found in this plan");

    const now = new Date();
    const nowIso = now.toISOString();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const sequenceMeta = plan?.meta?.sequence || {};
    const lastTaskCompletedDate = sequenceMeta.lastTaskCompletedDate || null;

    // Idempotency: if already completed, do nothing.
    if (completedTask.status === "completed") {
      plan.completionStatus = plan.completionStatus || {};
      plan.completionStatus[completedTaskId] = true;
      plan.meta.sequence = plan.meta.sequence || {};
      if (!plan.meta.sequence.lastTaskCompletedDate) plan.meta.sequence.lastTaskCompletedDate = today;
      upsertPlan(plan);
      return res.json({ data: { unlockedTaskId: null }, meta: { ts: nowIso, version: "v1" } });
    }

    if (!completedTask.isUnlocked) {
      throw badRequest("Task is locked");
    }
    const totalCount = Number(sequenceMeta.count || 21);
    const nextIndex = Number(sequenceMeta.nextIndex || 0);
    let unlockedTaskId = null;

    // Daily lock: only generate/unlock the next mission when the next day arrives.
    if (lastTaskCompletedDate === today) {
      // Still mark the task completed (already pending) but do not generate/unlock again.
      upsertTask({ ...completedTask, status: "completed", updatedAt: nowIso, completedAt: nowIso, isUnlocked: false });
      plan.completionStatus = plan.completionStatus || {};
      plan.completionStatus[completedTaskId] = true;
      upsertPlan(plan);
      return res.json({ data: { unlockedTaskId: null }, meta: { ts: nowIso, version: "v1" } });
    }

    // Mark completed and lock current task.
    upsertTask({ ...completedTask, status: "completed", updatedAt: nowIso, completedAt: nowIso, isUnlocked: false });

    // Store completion date for daily lock/unlock logic.
    plan.meta.sequence = plan.meta.sequence || {};
    plan.meta.sequence.lastTaskCompletedDate = today;

    if (nextIndex < totalCount) {
      const career = getCareerById(plan?.meta?.careerId);
      if (!career) throw badRequest("career not found for plan");
      const templates = Array.isArray(career.exampleTasks) ? career.exampleTasks : [];
      const projectId = completedTask.projectId;
      const progress = getProgressByUserId(userId);
      const adaptive = suggestAdaptiveDifficulty(progress?.behaviorMetrics);
      const targetDifficulty = adaptive?.targetDifficulty ?? 3;
      const createdTask = buildTaskAtIndex({
        idx: nextIndex,
        career,
        templates,
        projectId,
        userId,
        grade: plan?.meta?.generator?.grade || completedTask.grade || 11,
        availableTimePerDay: Number(plan?.meta?.generator?.availableTimePerDay || 90),
        subjectStream: plan?.meta?.subjectStream || completedTask.subjectStream,
        testRunId: plan?.meta?.generator?.testRunId || null,
        targetDifficulty,
        now: nowIso,
        startDate: new Date(`${plan?.dateRange?.start || today}T00:00:00.000Z`),
        isUnlocked: false,
        aiTask: plan?.meta?.generator?.aiRoadmap?.[nextIndex] || null
      });
      upsertTask(createdTask);
      plan.tasks.push(createdTask.id);
      plan.completionStatus[createdTask.id] = false;
      plan.meta.sequence.nextIndex = nextIndex + 1;
      unlockedTaskId = null;
    }

    plan.completionStatus = plan.completionStatus || {};
    plan.completionStatus[completedTaskId] = true;
    upsertPlan(plan);

    res.json({
      data: {
        unlockedTaskId: unlockedTaskId || null
      },
      meta: { ts: now, version: "v1" }
    });
  } catch (err) {
    next(err);
  } finally {
    if (lockKey) advanceLocks.delete(lockKey);
  }
}

