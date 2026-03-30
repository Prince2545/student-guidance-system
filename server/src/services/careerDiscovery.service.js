import { careerLibrary } from "../data/careerLibrary.js";
import { enrichPhase1Selection } from "../data/phase1RoleMetadata.js";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function safeNumber(n, fallback = 0) {
  const v = Number(n);
  return Number.isFinite(v) ? v : fallback;
}

function addTraits(dest, src = {}, multiplier = 1) {
  for (const [k, v] of Object.entries(src || {})) {
    const key = String(k);
    const amt = safeNumber(v, 0) * multiplier;
    if (!dest[key]) dest[key] = 0;
    dest[key] += amt;
  }
  return dest;
}

function userTraitMax(userTraits) {
  const vals = Object.values(userTraits || {}).map((x) => safeNumber(x, 0));
  return vals.length ? Math.max(...vals) : 0;
}

function traitSimilarity({ careerRequiredTraits, userTraits }) {
  const required = careerRequiredTraits || {};
  const keys = Object.keys(required);
  if (keys.length === 0) return 0;

  const maxUser = userTraitMax(userTraits);
  if (maxUser <= 0) return 0;

  let dot = 0;
  let careerSum = 0;
  for (const key of keys) {
    const cw = safeNumber(required[key], 0);
    const uw = safeNumber(userTraits?.[key], 0);
    dot += cw * uw;
    careerSum += cw;
  }

  const maxPossible = careerSum * maxUser;
  if (maxPossible <= 0) return 0;
  return clamp(dot / maxPossible, 0, 1);
}

function normalizePhase1Selections(phase1ImageSelections) {
  const arr = Array.isArray(phase1ImageSelections) ? phase1ImageSelections : [];
  if (arr.length === 0) return [];
  if (typeof arr[0] === "string") {
    return arr.map((s) =>
      enrichPhase1Selection({
        roleTag: null,
        careerId: null,
        scoringTag: String(s).toLowerCase(),
        interestTags: []
      })
    );
  }
  return arr.map((x) => enrichPhase1Selection(typeof x === "object" && x ? x : {}));
}

function aggregatePhase1SignalTags(selections) {
  const set = new Set();
  for (const s of selections) {
    for (const t of s.interestTags || []) set.add(String(t).toLowerCase());
    if (s.scoringTag && s.scoringTag !== "general") set.add(String(s.scoringTag).toLowerCase());
  }
  return [...set];
}

const INTEREST_DISPLAY = {
  tech: "technology",
  creative: "creative work",
  analysis: "analytical thinking",
  "hands-on": "hands-on work",
  people: "working with people",
  business: "business",
  science: "science",
  outdoors: "outdoor and field work",
  service: "service",
  leadership: "leadership",
  media: "media",
  experiments: "experimentation"
};

function displayInterestLabel(tag) {
  const t = String(tag || "").toLowerCase();
  return INTEREST_DISPLAY[t] || t;
}

function topTraitLabelsFromUser(userTraits, count = 3) {
  return topTraitEntries(userTraits, count).map(([k]) => TRAIT_LABELS[k] || k);
}

function buildWhySummary({ userSignalTags, userTraits, career }) {
  const mt = new Set((career.matchTags || career.tags || []).map((t) => String(t).toLowerCase()));
  const matchedProfile = (userSignalTags || []).filter((t) => mt.has(String(t).toLowerCase())).slice(0, 4);
  const traitLabs = topTraitLabelsFromUser(userTraits, 2);
  const chunks = [];
  if (matchedProfile.length) {
    const human = matchedProfile.map(displayInterestLabel).slice(0, 2);
    chunks.push(`Strong signals for ${human.join(" and ")}`);
  } else if (userSignalTags.length) {
    chunks.push(`Your picks emphasize ${userSignalTags.slice(0, 2).map(displayInterestLabel).join(" and ")}`);
  }
  if (traitLabs.length) {
    chunks.push(`Phase 2–3 answers lean toward ${traitLabs.join(" and ")}`);
  }
  if (!chunks.length) return "Explore the match details below to see how this career could fit.";
  return `${chunks.join(" — ")}.`;
}

function computeWhyMatches({ signalTags, career, userTraits }) {
  const mt = new Set((career.matchTags || career.tags || []).map((t) => String(t).toLowerCase()));
  const matchedTags = (signalTags || []).filter((t) => mt.has(String(t).toLowerCase())).slice(0, 3);

  const contributions = [];
  const required = career.requiredTraits || {};
  for (const [trait, cw] of Object.entries(required)) {
    const uw = safeNumber(userTraits?.[trait], 0);
    if (uw <= 0) continue;
    contributions.push({ trait, score: safeNumber(cw, 0) * uw });
  }
  contributions.sort((a, b) => b.score - a.score);
  const matchedTraits = contributions.slice(0, 3).map((x) => x.trait);

  return {
    matchedTags,
    matchedTraits
  };
}

function computePhase1RawByCareer(selections) {
  const DIRECT = 3;
  const PER_INTEREST = 1;
  const PER_STREAM = 1.5;
  const raw = Object.fromEntries(careerLibrary.map((c) => [c.id, 0]));

  for (const sel of selections) {
    if (sel.careerId && raw[sel.careerId] !== undefined) {
      raw[sel.careerId] += DIRECT;
    }
    for (const career of careerLibrary) {
      const mt = new Set((career.matchTags || career.tags || []).map((t) => String(t).toLowerCase()));
      for (const it of sel.interestTags || []) {
        const k = String(it).toLowerCase();
        if (mt.has(k)) raw[career.id] += PER_INTEREST;
      }
      if (sel.scoringTag && sel.scoringTag !== "general" && mt.has(sel.scoringTag)) {
        raw[career.id] += PER_STREAM;
      }
    }
  }

  const maxRaw = Math.max(0, ...Object.values(raw));
  const normalized = {};
  for (const c of careerLibrary) {
    normalized[c.id] = maxRaw > 0 ? clamp(raw[c.id] / maxRaw, 0, 1) : 0;
  }
  return { normalized, maxRaw };
}

function buildUserTraitsFromPhase2(phase2Responses, phase2Skipped) {
  const userTraits = {};
  if (phase2Skipped) return userTraits;
  const phase2 = Array.isArray(phase2Responses) ? phase2Responses : [];
  for (const r of phase2) {
    if (!r) continue;
    addTraits(userTraits, r.selectedOptionTraits || {}, 1);
    addTraits(userTraits, extractKeywordTraitWeights(r.freeText || ""), 1);
  }
  return userTraits;
}

function buildUserTraitsFromPhase3(phase3Responses, phase3Skipped) {
  const userTraits = {};
  if (phase3Skipped) return userTraits;
  const phase3 = Array.isArray(phase3Responses) ? phase3Responses : [];
  for (const r of phase3) {
    if (!r) continue;
    addTraits(userTraits, r.traitsHint || {}, 1);
    addTraits(userTraits, extractKeywordTraitWeights(r.text || ""), 1);
  }
  return userTraits;
}

function mergeTraits(a, b) {
  const out = { ...a };
  addTraits(out, b, 1);
  return out;
}

function topTraitEntries(userTraits = {}, count = 3) {
  return Object.entries(userTraits)
    .map(([k, v]) => [k, safeNumber(v, 0)])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count);
}

const TRAIT_KEYWORDS = {
  people: ["people", "team", "help", "care", "talk", "share", "mentor", "customer", "interview", "collaborat", "lead", "leadership"],
  service: ["service", "support", "care", "help", "patient", "customer", "assist", "empathy"],
  empathy: ["empathy", "understand", "feel", "listener", "compassion", "patient"],
  machines: ["machine", "machines", "system", "systems", "build", "code", "program", "data", "robot", "engineering"],
  analysis: ["analyz", "analysis", "research", "evaluate", "measure", "statistics", "evidence", "think", "validate"],
  structure: ["plan", "structure", "schedule", "organize", "framework", "method", "curriculum", "milestone", "process"],
  ideas: ["idea", "ideas", "create", "design", "write", "content", "concept", "draft", "story"],
  creativity: ["creative", "creativity", "original", "sketch", "iterate", "iteration", "draft"],
  experiments: ["experiment", "experiments", "test", "try", "prototype", "trial", "learning by doing"],
  leadership: ["lead", "leadership", "manage", "coordinate", "organize", "decision", "strategize"]
};

function extractKeywordTraitWeights(text) {
  const t = String(text || "").toLowerCase();
  const out = {};
  if (!t.trim()) return out;

  for (const [trait, keys] of Object.entries(TRAIT_KEYWORDS)) {
    let score = 0;
    for (const kw of keys) {
      if (t.includes(kw)) score += 1;
    }
    if (score > 0) out[trait] = score;
  }
  return out;
}

const ACTION_KEYWORDS = [
  "build",
  "analyze",
  "create",
  "help",
  "design",
  "plan",
  "solve",
  "test",
  "improve",
  "organize"
];

function extractActionKeywords(text) {
  const t = String(text || "").toLowerCase();
  if (!t.trim()) return [];
  return ACTION_KEYWORDS.filter((k) => t.includes(k));
}

const TRAIT_LABELS = {
  people: "People & collaboration",
  service: "Service mindset",
  empathy: "Empathy & understanding",
  machines: "Technical systems",
  analysis: "Analytical thinking",
  structure: "Planning & structure",
  ideas: "Ideas & ideation",
  creativity: "Creativity",
  experiments: "Experimentation",
  leadership: "Leadership & coordination"
};

function learningStyleFromTraits(userTraits = {}) {
  const entries = Object.entries(userTraits)
    .map(([k, v]) => [k, safeNumber(v, 0)])
    .filter(([, v]) => v > 0);

  entries.sort((a, b) => b[1] - a[1]);
  const topTrait = entries[0]?.[0] || null;

  if (!topTrait) return "Balanced learner";
  if (topTrait === "experiments" || topTrait === "machines") return "Hands-on explorer";
  if (topTrait === "structure") return "Structured planner";
  if (topTrait === "people" || topTrait === "leadership") return "Collaborative builder";
  if (topTrait === "analysis") return "Analytical thinker";
  return "Idea-driven learner";
}

function inferPhase3Analysis({ userTraits = {}, phase3Responses = [] }) {
  const text = (phase3Responses || []).map((r) => String(r?.text || "")).join(" ");
  const keywords = extractActionKeywords(text);
  const topTraits = topTraitEntries(userTraits, 3).map(([k]) => k);

  let personalityType = "Balanced explorer";
  if (topTraits.includes("people") || topTraits.includes("service")) personalityType = "People-focused contributor";
  else if (topTraits.includes("machines") || topTraits.includes("analysis")) personalityType = "Analytical builder";
  else if (topTraits.includes("ideas") || topTraits.includes("creativity")) personalityType = "Creative problem-solver";

  let interestDomain = "General";
  if (topTraits.includes("machines")) interestDomain = "Technology & systems";
  else if (topTraits.includes("service") || topTraits.includes("people")) interestDomain = "People & service";
  else if (topTraits.includes("ideas") || topTraits.includes("creativity")) interestDomain = "Design & ideas";
  else if (topTraits.includes("analysis") || topTraits.includes("experiments")) interestDomain = "Research & analysis";

  let problemSolvingStyle = "Iterative learner";
  if (topTraits.includes("structure")) problemSolvingStyle = "Structured planner";
  else if (topTraits.includes("experiments")) problemSolvingStyle = "Experiment-driven";
  else if (topTraits.includes("leadership")) problemSolvingStyle = "Decision-oriented collaborator";

  return {
    personalityType,
    interestDomain,
    problemSolvingStyle,
    keywords: Array.from(new Set(keywords)).slice(0, 8)
  };
}

function computeStrengthWeakAreas({ career, userTraits }) {
  const required = career.requiredTraits || {};
  const strengths = [];
  const weakAreas = [];
  for (const [trait, requiredScore] of Object.entries(required)) {
    const userScore = safeNumber(userTraits?.[trait], 0);
    if (userScore > 0.8) strengths.push(TRAIT_LABELS[trait] || trait);
    else if (safeNumber(requiredScore, 0) >= 0.7) weakAreas.push(TRAIT_LABELS[trait] || trait);
  }
  return {
    strengthTraits: Array.from(new Set(strengths)).slice(0, 3),
    weakAreas: Array.from(new Set(weakAreas)).slice(0, 3)
  };
}

function topBottomTraits(userTraits = {}) {
  const entries = Object.entries(userTraits).map(([k, v]) => [k, safeNumber(v, 0)]);
  entries.sort((a, b) => b[1] - a[1]);
  const top = entries.slice(0, 3).map(([k]) => TRAIT_LABELS[k] || k);
  const bottom = entries
    .slice(-3)
    .reverse()
    .map(([k]) => TRAIT_LABELS[k] || k);
  return { top, bottom };
}

export function scoreCareerTest({ phase1ImageSelections, phase2Responses, phase3Responses, skipped = {} }) {
  const phase1Selections = normalizePhase1Selections(phase1ImageSelections);
  const phase3 = Array.isArray(phase3Responses) ? phase3Responses : [];

  const phase2Skipped = Boolean(skipped?.phase2);
  const phase3Skipped = Boolean(skipped?.phase3);

  const userTraitsP2 = buildUserTraitsFromPhase2(phase2Responses, phase2Skipped);
  const userTraitsP3 = buildUserTraitsFromPhase3(phase3Responses, phase3Skipped);
  const userTraits = mergeTraits(userTraitsP2, userTraitsP3);

  const { normalized: phase1ByCareerId } = computePhase1RawByCareer(phase1Selections);
  const signalTags = aggregatePhase1SignalTags(phase1Selections);

  const W1 = 0.4;
  const W2 = 0.3;
  const W3 = 0.3;
  let w1 = W1;
  let w2 = phase2Skipped ? 0 : W2;
  let w3 = phase3Skipped ? 0 : W3;
  const wSum = w1 + w2 + w3;
  w1 /= wSum;
  w2 /= wSum;
  w3 /= wSum;

  const ranked = careerLibrary
    .map((career) => {
      const p1 = safeNumber(phase1ByCareerId[career.id], 0);
      const p2 = phase2Skipped
        ? 0
        : traitSimilarity({ careerRequiredTraits: career.requiredTraits, userTraits: userTraitsP2 });
      const p3 = phase3Skipped
        ? 0
        : traitSimilarity({ careerRequiredTraits: career.requiredTraits, userTraits: userTraitsP3 });
      const combined = w1 * p1 + w2 * p2 + w3 * p3;
      const confidence = clamp(combined * 100, 0, 100);
      const signalBreakdown = {
        phase1Score: Math.round(p1 * 100),
        phase2Score: phase2Skipped ? null : Math.round(p2 * 100),
        phase3Score: phase3Skipped ? null : Math.round(p3 * 100),
        phase1InterestScore: Math.round(p1 * 100),
        phase2SignalUsed: !phase2Skipped,
        phase3SignalUsed: !phase3Skipped,
        weightsUsed: { w1, w2, w3 }
      };
      const quality = computeStrengthWeakAreas({ career, userTraits });
      const whyMatches = computeWhyMatches({ signalTags, career, userTraits });
      const whySummary = buildWhySummary({ userSignalTags: signalTags, userTraits, career });

      return {
        careerId: career.id,
        careerName: career.name,
        subjectStream: career.subjectStream,
        matchPercent: Math.round(confidence),
        confidence: Math.round(confidence),
        whyMatches,
        whySummary,
        signalBreakdown,
        strengthTraits: quality.strengthTraits,
        weakAreas: quality.weakAreas
      };
    })
    .sort((a, b) => b.confidence - a.confidence || (a.careerId < b.careerId ? -1 : a.careerId > b.careerId ? 1 : 0));

  const top = ranked.slice(0, 3);
  const subjectStreamSuggestion = (() => {
    const counts = new Map();
    for (const r of top) counts.set(r.subjectStream, (counts.get(r.subjectStream) || 0) + 1);
    let best = null;
    let bestCount = -1;
    for (const [stream, count] of counts.entries()) {
      if (count > bestCount) {
        best = stream;
        bestCount = count;
      }
    }
    return best || top[0]?.subjectStream || "General";
  })();

  const labels = signalTags.length ? signalTags : ["general"];
  const values = labels.map(() => (labels.length ? 100 / labels.length : 0));

  const { top: strengths, bottom: weaknesses } = topBottomTraits(userTraits);
  const personalityTraits = Object.entries(userTraits)
    .sort((a, b) => safeNumber(b[1], 0) - safeNumber(a[1], 0))
    .slice(0, 3)
    .map(([k]) => TRAIT_LABELS[k] || k);
  const phase3Analysis = inferPhase3Analysis({ userTraits, phase3Responses: phase3 });

  return {
    interestDistribution: { labels, values },
    subjectStreamSuggestion,
    ranked: top,
    personalityTraits,
    phase3Analysis,
    learningStyle: learningStyleFromTraits(userTraits),
    strengths,
    weaknesses,
    analysisMeta: {
      skipped: { phase2: phase2Skipped, phase3: phase3Skipped },
      totalCareers: careerLibrary.length
    }
  };
}

