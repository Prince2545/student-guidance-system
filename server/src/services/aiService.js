import { config } from "../config.js";
import {
  buildAnalyzeTestPrompt,
  buildDashboardAnalysisPrompt,
  buildEvaluateTaskPrompt,
  buildGeneratePortfolioPrompt,
  buildGenerateQuestionsPrompt,
  buildGenerateScenariosPrompt,
  buildGenerateTasksPrompt
} from "./promptTemplates.js";

const inFlight = new Map();
const resultCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function now() {
  return Date.now();
}

function safeLog(...args) {
  if (!config.aiDebug) return;
  // eslint-disable-next-line no-console
  console.log("[ai-service]", ...args);
}

function buildCacheKey(feature, payload) {
  return `${feature}:${JSON.stringify(payload || {})}`;
}

function getCached(key) {
  const hit = resultCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt < now()) {
    resultCache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value) {
  resultCache.set(key, { value, expiresAt: now() + CACHE_TTL_MS });
}

function makeFallback(feature, payload = {}) {
  const career = String(payload?.career || "the selected career").trim();
  if (feature === "generate-questions") {
    const questionBank = [
      `Which activity feels most meaningful when you think about ${career}?`,
      `In a school project related to ${career}, what role would you naturally take first?`,
      `When solving a difficult ${career} problem, what is your preferred first step?`,
      `What kind of outcome in ${career} work gives you the strongest sense of achievement?`,
      `How do you usually improve your performance in ${career}-style tasks?`,
      `When working with teammates in ${career}, what contribution do you make best?`,
      `If given a new ${career} challenge, how do you organize your learning plan?`
    ];
    return {
      questions: questionBank.slice(0, 7).map((question, i) => ({
        id: `q${i + 1}`,
        question,
        options: [
          { id: "a", text: "I begin with a clear step-by-step plan", trait: "structure", traitMap: { structure: 2, analysis: 1 } },
          { id: "b", text: "I start building/testing quickly and iterate", trait: "experiments", traitMap: { experiments: 2, machines: 1 } },
          { id: "c", text: "I discuss with others and align on direction", trait: "people", traitMap: { people: 2, leadership: 1 } },
          { id: "d", text: "I research deeply before taking action", trait: "analysis", traitMap: { analysis: 2, structure: 1 } }
        ],
        difficulty: i < 2 ? "beginner" : i < 4 ? "intermediate" : "advanced"
      }))
    };
  }
  if (feature === "generate-scenarios") {
    const scenarioBank = [
      `You are assigned a beginner-level ${career} task with a tight deadline and limited guidance. What do you do first?`,
      `A teammate in your ${career} project is blocked and progress is slowing. How do you respond?`,
      `Your first ${career} attempt failed quality checks. What is your next move?`,
      `You have two possible approaches for a ${career} solution with different tradeoffs. How do you choose?`,
      `You must present your ${career} work to a mentor. How do you prepare your explanation?`
    ];
    return {
      scenarios: scenarioBank.slice(0, 5).map((scenario, i) => ({
        id: `s${i + 1}`,
        scenario,
        options: [
          { id: "a", text: "Define constraints and make a structured plan", behavior: "planner", traitMap: { structure: 2, analysis: 1 } },
          { id: "b", text: "Prototype quickly, test, and refine", behavior: "iterative", traitMap: { experiments: 2, creativity: 1 } },
          { id: "c", text: "Collaborate early and gather feedback", behavior: "collaborative", traitMap: { people: 2, leadership: 1 } },
          { id: "d", text: "Compare evidence and choose best tradeoff", behavior: "analytical", traitMap: { analysis: 2, structure: 1 } }
        ],
        focus: "decision-making"
      }))
    };
  }
  if (feature === "analyze-test") {
    return {
      recommended_careers: ["Software Developer", "Data Analyst", "Product Designer"],
      strengths: ["Analytical thinking", "Consistency", "Task ownership"],
      weaknesses: ["Communication clarity", "Time estimation"],
      personality_type: "Practical Problem Solver",
      confidence_score: "72%",
      reasoning: "Responses indicate practical execution bias with strong analysis and structured planning."
    };
  }
  if (feature === "generate-tasks") {
    return {
      tasks: Array.from({ length: 14 }).map((_, i) => ({
        day: i + 1,
        level: i < 5 ? "beginner" : i < 10 ? "intermediate" : "advanced",
        title: `Day ${i + 1} mission`,
        description: "Complete one practical activity tied to the target career pathway.",
        time_required: "60 minutes",
        resources: ["Official docs", "One tutorial", "Practice worksheet"],
        expected_output: "A concrete deliverable with reflection notes."
      }))
    };
  }
  if (feature === "evaluate-task") {
    return {
      score: 68,
      feedback: "Submission shows progress but lacks measurable validation and clarity in final output.",
      improvements: [
        "Add explicit success criteria",
        "Include evidence of testing",
        "Summarize what changed after feedback"
      ],
      next_step: "Revise the submission with measurable acceptance checks."
    };
  }
  if (feature === "dashboard-analysis") {
    return {
      progress_summary: "Steady progress with moderate completion consistency and improving streak.",
      weak_areas: ["Time estimation", "Documentation quality"],
      strong_areas: ["Task completion", "Execution consistency"],
      recommendations: ["Prioritize one high-impact task daily", "Add end-of-day reflection", "Track estimated vs actual time"]
    };
  }
  if (feature === "generate-portfolio") {
    return {
      projects: [
        {
          title: "Guided Learning Project",
          description: "Completed a structured multi-day pathway and produced practical outputs.",
          skills: ["Planning", "Execution", "Reflection"],
          impact: "Improved consistency and built portfolio-ready artifacts."
        }
      ]
    };
  }
  return {};
}

function parseJsonLoose(content) {
  if (!content || typeof content !== "string") return null;
  const raw = content.trim();
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      const sliced = raw.slice(start, end + 1);
      try {
        return JSON.parse(sliced);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function validateFeaturePayload(feature, data) {
  if (!data || typeof data !== "object") return false;
  if (feature === "generate-questions") return Array.isArray(data.questions);
  if (feature === "generate-scenarios") return Array.isArray(data.scenarios);
  if (feature === "analyze-test") return Array.isArray(data.recommended_careers) && typeof data.reasoning === "string";
  if (feature === "generate-tasks") return Array.isArray(data.tasks);
  if (feature === "evaluate-task") return Number.isFinite(Number(data.score)) && typeof data.feedback === "string";
  if (feature === "dashboard-analysis")
    return typeof data.progress_summary === "string" && Array.isArray(data.weak_areas) && Array.isArray(data.strong_areas);
  if (feature === "generate-portfolio") return Array.isArray(data.projects);
  return true;
}

function buildPrompt(feature, payload = {}) {
  if (feature === "generate-questions") return buildGenerateQuestionsPrompt(payload);
  if (feature === "generate-scenarios") return buildGenerateScenariosPrompt(payload);
  if (feature === "analyze-test") return buildAnalyzeTestPrompt(payload);
  if (feature === "generate-tasks") return buildGenerateTasksPrompt(payload);
  if (feature === "evaluate-task") return buildEvaluateTaskPrompt(payload);
  if (feature === "dashboard-analysis") return buildDashboardAnalysisPrompt(payload);
  if (feature === "generate-portfolio") return buildGeneratePortfolioPrompt(payload);
  return "Return JSON only.";
}

async function nimChatCompletion({ feature, payload, attempt = 1 }) {
  const url = `${config.nimBaseUrl}/chat/completions`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.aiTimeoutMs);
  try {
    const prompt = buildPrompt(feature, payload);
    const resp = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.nvidiaApiKey}`
      },
      body: JSON.stringify({
        model: config.nimModel,
        messages: [
          {
            role: "system",
            content: "You are a strict JSON generator for a student guidance backend."
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 1800
      })
    });
    if (!resp.ok) {
      throw new Error(`NIM request failed: ${resp.status}`);
    }
    const json = await resp.json();
    const content = json?.choices?.[0]?.message?.content || "";
    const parsed = parseJsonLoose(content);
    if (parsed && validateFeaturePayload(feature, parsed)) return parsed;

    if (attempt >= 2) {
      throw new Error("Invalid JSON returned by model");
    }
    safeLog("retrying invalid-json", { feature });
    return nimChatCompletion({ feature, payload: { ...payload, retry_reason: "invalid_json" }, attempt: 2 });
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateAiStructured(feature, payload = {}) {
  const key = buildCacheKey(feature, payload);
  const cached = getCached(key);
  if (cached) return { data: cached, source: "cache" };

  if (inFlight.has(key)) {
    const data = await inFlight.get(key);
    return { data, source: "dedupe" };
  }

  const worker = (async () => {
    if (!config.nvidiaApiKey || config.aiProvider === "mock") {
      const fallback = makeFallback(feature, payload);
      setCached(key, fallback);
      return fallback;
    }
    try {
      safeLog("request", { feature });
      const out = await nimChatCompletion({ feature, payload });
      setCached(key, out);
      safeLog("response_ok", { feature });
      return out;
    } catch (err) {
      safeLog("response_error", { feature, message: err.message });
      const fallback = makeFallback(feature, payload);
      setCached(key, fallback);
      return fallback;
    }
  })();

  inFlight.set(key, worker);
  try {
    const data = await worker;
    return { data, source: "model_or_fallback" };
  } finally {
    inFlight.delete(key);
  }
}

export function __internal() {
  return { parseJsonLoose, validateFeaturePayload, makeFallback };
}
