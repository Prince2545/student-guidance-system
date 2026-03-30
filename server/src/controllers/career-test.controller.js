import { makeId } from "../util/ids.js";
import { badRequest } from "../models/schemas.js";
import { scoreCareerTest } from "../services/careerDiscovery.service.js";
import { careerLibrary } from "../data/careerLibrary.js";
import { getLatestCareerTestByUserId, upsertCareerTest } from "../repositories/careerTest.repo.js";
import { generateAiStructured } from "../services/aiService.js";

function assertCareerAnalyzePayload(payload) {
  if (!payload) throw badRequest("payload required");
  const phase1ImageSelections = payload.phase1ImageSelections || payload.phase1 || [];
  if (!Array.isArray(phase1ImageSelections)) throw badRequest("phase1ImageSelections must be an array");
  if (phase1ImageSelections.length < 1 || phase1ImageSelections.length > 8) {
    throw badRequest("phase1ImageSelections must be 1..8 selections");
  }

  for (const entry of phase1ImageSelections) {
    if (typeof entry === "string") continue;
    if (!entry || typeof entry !== "object") throw badRequest("phase1ImageSelections entries must be strings or objects");
    if (entry.roleTag != null && typeof entry.roleTag !== "string") throw badRequest("phase1.roleTag must be a string");
    if (entry.careerId != null && typeof entry.careerId !== "string") throw badRequest("phase1.careerId must be a string");
    if (entry.scoringTag != null && typeof entry.scoringTag !== "string") throw badRequest("phase1.scoringTag must be a string");
    if (entry.interestTags != null && !Array.isArray(entry.interestTags)) throw badRequest("phase1.interestTags must be an array");
    for (const t of entry.interestTags || []) {
      if (typeof t !== "string") throw badRequest("phase1.interestTags must contain only strings");
    }
  }

  const phase2Responses = payload.phase2Responses || payload.phase2 || [];
  if (!Array.isArray(phase2Responses)) throw badRequest("phase2Responses must be an array");

  const phase3Responses = payload.phase3Responses || payload.phase3 || [];
  if (!Array.isArray(phase3Responses)) throw badRequest("phase3Responses must be an array");

  for (const r of phase2Responses) {
    if (!r || typeof r !== "object") throw badRequest("phase2Responses entries must be objects");
    if (!r.questionId || typeof r.questionId !== "string") throw badRequest("phase2Responses.questionId required");
    if (r.freeText && typeof r.freeText !== "string") throw badRequest("phase2Responses.freeText must be a string");
    if (r.selectedOptionId && typeof r.selectedOptionId !== "string") throw badRequest("phase2Responses.selectedOptionId must be a string");
  }

  for (const r of phase3Responses) {
    if (!r || typeof r !== "object") throw badRequest("phase3Responses entries must be objects");
    if (!r.scenarioId || typeof r.scenarioId !== "string") throw badRequest("phase3Responses.scenarioId required");
    if (r.text && typeof r.text !== "string") throw badRequest("phase3Responses.text must be a string");
  }

  const skipped = payload.skipped || {};
  if (skipped && typeof skipped !== "object") throw badRequest("skipped must be an object");

  return { phase1ImageSelections, phase2Responses, phase3Responses, skipped };
}

function mapAiToLegacyAnalysis(ai, fallback) {
  const fallbackRanked = Array.isArray(fallback?.ranked) ? fallback.ranked : [];
  const recommendedRaw = ai?.recommended_careers;
  const recommended = Array.isArray(recommendedRaw)
    ? recommendedRaw.slice(0, 5)
    : typeof recommendedRaw === "string" && recommendedRaw.trim()
      ? [recommendedRaw.trim()]
      : [];
  if (!recommended.length) return fallback;

  function normalizeName(v) {
    return String(v || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function parseRecommendedItem(item) {
    if (typeof item === "string") return { title: item, confidence: null, stream: null };
    if (item && typeof item === "object") {
      return {
        title: item.title || item.name || item.career || "",
        confidence: item.confidence ?? item.matchPercent ?? null,
        stream: item.stream || item.subjectStream || null
      };
    }
    return { title: "", confidence: null, stream: null };
  }

  function resolveLibraryCareer(parsed, idx) {
    const titleNorm = normalizeName(parsed.title);
    let lib = null;
    if (titleNorm) {
      lib = careerLibrary.find((c) => normalizeName(c.name) === titleNorm) || null;
      if (!lib) {
        lib =
          careerLibrary.find((c) => normalizeName(c.name).includes(titleNorm) || titleNorm.includes(normalizeName(c.name))) || null;
      }
    }
    if (!lib) {
      const fb = fallbackRanked[idx] || fallbackRanked[0] || null;
      if (fb?.careerId) {
        lib = careerLibrary.find((c) => c.id === fb.careerId) || null;
      }
    }
    return lib;
  }

  const ranked = recommended
    .map((item, idx) => {
      const parsed = parseRecommendedItem(item);
      const lib = resolveLibraryCareer(parsed, idx);
      const confidenceRawGlobal = Number(String(ai?.confidence_score || "").replace("%", ""));
      const confidenceRawItem = Number(parsed.confidence);
      const confidenceBase = Number.isFinite(confidenceRawItem)
        ? confidenceRawItem
        : Number.isFinite(confidenceRawGlobal)
          ? confidenceRawGlobal - idx * 4
          : 75 - idx * 8;
      const confidence = Math.max(0, Math.min(100, confidenceBase));
      const fallbackCareer = fallbackRanked[idx] || fallbackRanked[0] || null;
      const stableCareerId = lib?.id || fallbackCareer?.careerId || null;
      const stableCareerName = lib?.name || parsed.title || fallbackCareer?.careerName || "Career Option";
      const stableStream = lib?.subjectStream || parsed.stream || fallbackCareer?.subjectStream || fallback?.subjectStreamSuggestion || "General";

      return {
        careerId: stableCareerId,
        careerName: stableCareerName,
        subjectStream: stableStream,
        matchPercent: Math.round(confidence),
        confidence: Math.round(confidence),
        title: stableCareerName,
        stream: stableStream,
        whyMatches: { matchedTags: [], matchedTraits: [] },
        whySummary: ai?.reasoning || "Recommended by AI analysis based on response patterns.",
        signalBreakdown: {
          phase1Score: null,
          phase2Score: null,
          phase3Score: null,
          phase1InterestScore: null,
          phase2SignalUsed: true,
          phase3SignalUsed: true,
          weightsUsed: { w1: 0.34, w2: 0.33, w3: 0.33 },
          aiDriven: true
        },
        strengthTraits: Array.isArray(ai?.strengths) ? ai.strengths.slice(0, 3) : [],
        weakAreas: Array.isArray(ai?.weaknesses) ? ai.weaknesses.slice(0, 3) : []
      };
    })
    .filter((r) => Boolean(r.careerId))
    .slice(0, 3);

  if (!ranked.length) return fallback;

  const normalizedCareers = ranked.map((r) => ({
    title: r.careerName || r.title || "Career Option",
    confidence: Number(r.confidence ?? r.matchPercent ?? 0),
    stream: r.subjectStream || r.stream || "General"
  }));

  return {
    ...fallback,
    ranked,
    normalizedCareers,
    subjectStreamSuggestion: ranked[0]?.subjectStream || fallback.subjectStreamSuggestion,
    personalityTraits: Array.isArray(ai?.strengths) ? ai.strengths.slice(0, 3) : fallback.personalityTraits,
    phase3Analysis: {
      ...(fallback.phase3Analysis || {}),
      personalityType: ai?.personality_type || fallback?.phase3Analysis?.personalityType || "Balanced explorer",
      keywords: Array.isArray(ai?.strengths) ? ai.strengths.slice(0, 5) : fallback?.phase3Analysis?.keywords || []
    },
    strengths: Array.isArray(ai?.strengths) ? ai.strengths.slice(0, 5) : fallback.strengths,
    weaknesses: Array.isArray(ai?.weaknesses) ? ai.weaknesses.slice(0, 5) : fallback.weaknesses,
    analysisMeta: {
      ...(fallback.analysisMeta || {}),
      aiDriven: true
    }
  };
}

export async function analyzeCareerTest(req, res, next) {
  try {
    const { phase1ImageSelections, phase2Responses, phase3Responses, skipped } = assertCareerAnalyzePayload(req.body);
    const userId = req.auth.sub;

    const fallbackAnalysis = scoreCareerTest({ phase1ImageSelections, phase2Responses, phase3Responses, skipped });
    const aiPayload = {
      career: fallbackAnalysis?.ranked?.[0]?.careerName || "",
      user_data: {
        phase1ImageSelections,
        phase2Responses,
        phase3Responses,
        skipped
      },
      task_data: {},
      progress_data: {}
    };

    // Use AI analysis when available; keep strict fallback to existing deterministic scorer.
    const aiResult = req?.body?.disableAi
      ? { data: null }
      : await generateAiStructured("analyze-test", aiPayload).catch(() => ({ data: null }));
    const maybeAi = aiResult?.data;
    const analysis = maybeAi ? mapAiToLegacyAnalysis(maybeAi, fallbackAnalysis) : fallbackAnalysis;

    const now = new Date().toISOString();
    const testRun = {
      id: makeId("career_run"),
      userId,
      createdAt: now,
      updatedAt: now,
      responses: {
        phase1ImageSelections,
        phase2Responses,
        phase3Responses,
        skipped,
      },
      analysis,
    };

    const persisted = upsertCareerTest({ userId, testRun });
    res.json({
      data: { testRun: persisted.testRun || testRun, latestAnalysis: analysis },
      meta: { ts: now, version: "v1" },
    });
  } catch (err) {
    next(err);
  }
}

export function getLatestCareerResult(req, res, next) {
  try {
    const userId = req.auth.sub;
    const latest = getLatestCareerTestByUserId(userId);
    res.json({
      data: latest ? latest.testRun : null,
      meta: { ts: new Date().toISOString(), version: "v1" },
    });
  } catch (err) {
    next(err);
  }
}

export function getCareerLibraryCatalog(req, res, next) {
  try {
    const data = [...careerLibrary]
      .map((c) => ({ id: c.id, name: c.name, subjectStream: c.subjectStream }))
      .sort((a, b) => a.name.localeCompare(b.name));
    res.json({
      data,
      meta: { ts: new Date().toISOString(), version: "v1" },
    });
  } catch (err) {
    next(err);
  }
}

