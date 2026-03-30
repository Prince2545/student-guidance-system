import { makeId } from "../util/ids.js";
import { generateAiStructured } from "../services/aiService.js";

function inferCategory(text) {
  const t = text.toLowerCase();
  if (t.includes("exam") || t.includes("study")) return "academic";
  if (t.includes("portfolio") || t.includes("resume")) return "career";
  if (t.includes("habit") || t.includes("routine")) return "habits";
  return "skill";
}

export function generateFromIdea(req, res) {
  const idea = String(req.body?.idea || "").trim();
  if (!idea) {
    return res.status(400).json({ error: { message: "idea required", status: 400 }, meta: { ts: new Date().toISOString(), version: "v1" } });
  }
  const category = inferCategory(idea);
  const tasks = [
    {
      id: makeId("ait"),
      title: `Plan: ${idea.slice(0, 50)}`,
      description: "Break down the idea and define deliverable output.",
      category,
      priority: "high",
      estimatedTime: 60,
      steps: ["Define scope", "List milestones", "Start first execution block"]
    },
    {
      id: makeId("ait"),
      title: "Research resources",
      description: "Collect top 3 references for execution.",
      category: "skill",
      priority: "medium",
      estimatedTime: 45,
      steps: ["Search", "Bookmark", "Summarize findings"]
    }
  ];
  res.json({ data: { idea, tasks }, meta: { ts: new Date().toISOString(), version: "v1", provider: "mock-ai" } });
}

function wrapData(data, source = "ai") {
  return {
    data,
    meta: {
      ts: new Date().toISOString(),
      version: "v1",
      source
    }
  };
}

function ensureObject(value) {
  return value && typeof value === "object" ? value : {};
}

export async function generateQuestions(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("generate-questions", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function generateScenarios(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("generate-scenarios", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function analyzeTest(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("analyze-test", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function generateTasks(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("generate-tasks", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function evaluateTask(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("evaluate-task", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function dashboardAnalysis(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("dashboard-analysis", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}

export async function generatePortfolio(req, res, next) {
  try {
    const payload = ensureObject(req.body);
    const result = await generateAiStructured("generate-portfolio", payload);
    res.json(wrapData(result.data, result.source));
  } catch (err) {
    next(err);
  }
}
