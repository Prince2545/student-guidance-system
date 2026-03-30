import { useEffect, useMemo, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";
import { buildPhase1Rounds } from "../utils/buildPhase1Rounds.js";
import CareerPhase1Images, { PHASE1_IMAGE_POOL } from "./CareerPhase1Images.jsx";
import CareerPhase2Questions, { PHASE2_QUESTION_POOL } from "./CareerPhase2Questions.jsx";
import CareerPhase3Scenarios, { PHASE3_SCENARIO_POOL } from "./CareerPhase3Scenarios.jsx";
import CareerResultsDashboard from "./CareerResultsDashboard.jsx";
import { Api } from "../api/endpoints.js";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function makeRng(seed) {
  // Simple deterministic PRNG for stable question sets per run.
  let t = seed >>> 0;
  return () => {
    t ^= t << 13;
    t ^= t >>> 17;
    t ^= t << 5;
    return (t >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const PHASE1_OPTIONS_PER_ROUND = 4;

function deriveTraitsFromPhase2Local(phase2Responses = []) {
  // Used only for scenario ordering in the UI.
  const vec = {};
  for (const r of phase2Responses) {
    const traits = r?.selectedOptionTraits || {};
    for (const [k, v] of Object.entries(traits)) vec[k] = (vec[k] || 0) + Number(v || 0);
  }
  return vec;
}

function pickScenarioSequenceFromPool(poolInput, traitsVec, seed, count = 5) {
  const rng = makeRng(seed);
  const pool = [...(Array.isArray(poolInput) ? poolInput : PHASE3_SCENARIO_POOL)].map((s) => {
    const hint = s.traitsHint || {};
    const score = Object.entries(hint).reduce((acc, [k, v]) => acc + Number(v || 0) * Number(traitsVec?.[k] || 0), 0);
    return { s, score, jitter: rng() * 0.01 };
  });
  pool.sort((a, b) => b.score - a.score || b.jitter - a.jitter);
  return pool.slice(0, count).map((x) => x.s);
}

function validatePhase3Text(text, minWords, maxWords) {
  const t = String(text || "").trim();
  const words = t ? t.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  if (!t || wordCount === 0) {
    return { wordCount, tooShort: true, isValid: false, reason: "empty", message: "Please write an answer." };
  }

  if (wordCount < minWords) {
    return {
      wordCount,
      tooShort: true,
      isValid: false,
      reason: "tooShort",
      message: `Need at least ${minWords} words.`
    };
  }

  const normalized = t.toLowerCase().replace(/[’]/g, "'");
  const normalizedCompact = normalized.replace(/[^a-z0-9\s']/g, " ");
  const bannedPhrases = ["i don't know", "i dont know", "idk", "nothing"];
  const hasBannedPhrase = bannedPhrases.some((p) => normalizedCompact.includes(p));
  if (hasBannedPhrase) {
    return {
      wordCount,
      tooShort: false,
      isValid: false,
      reason: "bannedPhrase",
      message: 'Avoid answers like "I don\'t know", "idk", or "nothing".'
    };
  }

  // Reject low-unique/repetitive answers.
  const cleanedWords = words
    .map((w) => w.toLowerCase().replace(/[^a-z0-9']/g, ""))
    .filter(Boolean);
  const uniqueWords = new Set(cleanedWords).size;
  const minUnique = Math.max(10, Math.floor(minWords * 0.2)); // e.g., 50 -> 10
  const uniqueRatio = wordCount ? uniqueWords / wordCount : 0;

  const isLowUnique = uniqueWords < minUnique || uniqueRatio < 0.22;
  if (isLowUnique) {
    return {
      wordCount,
      tooShort: false,
      isValid: false,
      reason: "lowUnique",
      message: "Please write a more detailed answer with varied wording."
    };
  }

  return {
    wordCount,
    tooShort: false,
    isValid: true,
    reason: "ok",
    message: "Looks good. You can continue."
  };
}

export default function CareerDiscoveryFlow({ onTasksReady }) {
  const analyzeCareerTest = useGuidanceStore((s) => s.analyzeCareerTest);
  const generateCareerTasks = useGuidanceStore((s) => s.generateCareerTasks);
  const activateCareerOwnTasks = useGuidanceStore((s) => s.activateCareerOwnTasks);
  const retakeCareerTest = useGuidanceStore((s) => s.retakeCareerTest);
  const setOnboardingComplete = useGuidanceStore((s) => s.setOnboardingComplete);
  const setSelectedCareerIdGlobal = useGuidanceStore((s) => s.setSelectedCareerId);
  const setCareerAnalysisFromDirectChoice = useGuidanceStore((s) => s.setCareerAnalysisFromDirectChoice);

  const PHASE1_TOTAL = 7; // 6-8
  const PHASE2_TOTAL = 7; // 6-8
  const PHASE3_TOTAL = 5; // 4-6
  const TOTAL_DISCOVERY_STEPS = PHASE1_TOTAL + PHASE2_TOTAL + PHASE3_TOTAL;
  const PHASE3_MIN_WORDS = 50;
  const PHASE3_MAX_WORDS = 500;

  const runSeed = useMemo(() => Date.now(), []);
  const phase2Seed = useMemo(() => runSeed ^ 0xa53a1, [runSeed]);
  const phase3Seed = useMemo(() => runSeed ^ 0x77c0f, [runSeed]);

  const phase1Rounds = useMemo(() => {
    const rng = makeRng(runSeed ^ 0x1234);
    return buildPhase1Rounds(PHASE1_IMAGE_POOL, PHASE1_TOTAL, PHASE1_OPTIONS_PER_ROUND, rng);
  }, [runSeed, PHASE1_TOTAL]);

  const [aiPhase2Pool, setAiPhase2Pool] = useState([]);
  const [aiPhase3Pool, setAiPhase3Pool] = useState([]);

  const phase2Questions = useMemo(() => {
    if (Array.isArray(aiPhase2Pool) && aiPhase2Pool.length > 0) return aiPhase2Pool.slice(0, PHASE2_TOTAL);
    const rng = makeRng(phase2Seed);
    const shuffled = shuffle(PHASE2_QUESTION_POOL, rng);
    return shuffled.slice(0, PHASE2_TOTAL);
  }, [aiPhase2Pool, phase2Seed, PHASE2_TOTAL]);

  const [stage, setStage] = useState("phase1"); // phase1, phase2, phase3, results
  const [phase1Index, setPhase1Index] = useState(0);
  const [phase1Selections, setPhase1Selections] = useState([]); // array of tags (one per question)

  const [phase2Index, setPhase2Index] = useState(0);
  const [phase2Responses, setPhase2Responses] = useState({}); // qid -> { selectedOptionId, freeText, selectedOptionTraits }

  const [phase3Index, setPhase3Index] = useState(0);
  const [phase3Scenarios, setPhase3Scenarios] = useState([]); // scenario objects
  const [phase3Responses, setPhase3Responses] = useState({}); // sid -> text
  const [skipped, setSkipped] = useState({ phase2: false, phase3: false });

  const [analysis, setAnalysis] = useState(null);
  const [selectedCareerId, setSelectedCareerId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showTaskSetup, setShowTaskSetup] = useState(false);
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [careerCatalog, setCareerCatalog] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [knowCareerOpen, setKnowCareerOpen] = useState(false);

  const [taskSetup, setTaskSetup] = useState({
    grade: 11,
    availableTimePerDay: 90
  });


  const TOP_STEPS = 4; // phase1, phase2, phase3, results
  const topStepNum = stage === "phase1" ? 1 : stage === "phase2" ? 2 : stage === "phase3" ? 3 : 4;

  const phase1Round = phase1Rounds[phase1Index] || [];
  const phase1SelectedTag = phase1Selections[phase1Index] || null;
  const canContinuePhase1 = Boolean(phase1SelectedTag);

  const phase2Question = phase2Questions[phase2Index] || null;
  const currentPhase2Value = phase2Question ? phase2Responses[phase2Question.id] || {} : {};
  const canContinuePhase2 = Boolean(currentPhase2Value?.selectedOptionId || String(currentPhase2Value?.freeText || "").trim());

  const phase3Scenario = phase3Scenarios[phase3Index] || null;
  const phase3Text = phase3Scenario ? phase3Responses[phase3Scenario.id] || "" : "";
  const phase3Validation = useMemo(
    () => validatePhase3Text(phase3Text, PHASE3_MIN_WORDS, PHASE3_MAX_WORDS),
    [phase3Text, PHASE3_MIN_WORDS, PHASE3_MAX_WORDS]
  );
  const canContinuePhase3 = phase3Validation.isValid;

  useEffect(() => {
    if (stage !== "phase2" || careerCatalog.length) return;
    let cancelled = false;
    setCatalogError("");
    Api.careerLibraryCatalog()
      .then((resp) => {
        if (cancelled) return;
        const rows = Array.isArray(resp?.data) ? resp.data : [];
        setCareerCatalog(rows);
      })
      .catch((e) => {
        if (!cancelled) setCatalogError(e.message || String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [stage, careerCatalog.length]);

  useEffect(() => {
    if (stage !== "phase2") return;
    if (aiPhase2Pool.length > 0 && aiPhase3Pool.length > 0) return;
    let cancelled = false;

    (async () => {
      try {
        const [qResp, sResp] = await Promise.all([
          Api.aiGenerateQuestions({
            career: selectedCareerId || analysis?.ranked?.[0]?.careerName || "",
            user_data: {},
            progress_data: {}
          }),
          Api.aiGenerateScenarios({
            career: selectedCareerId || analysis?.ranked?.[0]?.careerName || "",
            user_data: {},
            progress_data: {}
          })
        ]);
        if (cancelled) return;

        const normalizedQuestions = (Array.isArray(qResp?.data?.questions) ? qResp.data.questions : [])
          .map((q, qi) => ({
            id: q?.id || `ai_q_${qi + 1}`,
            prompt: q?.question || q?.prompt || `Question not available`,
            options: (Array.isArray(q?.options) ? q.options : []).slice(0, 4).map((o, oi) => ({
              id: o?.id || `opt_${oi + 1}`,
              label: o?.text || `Option ${oi + 1}`,
              traits:
                o?.traitMap && typeof o.traitMap === "object"
                  ? o.traitMap
                  : o?.trait
                    ? { [String(o.trait)]: 2 }
                    : {}
            }))
          }))
          .filter((q) => q.options.length >= 3);

        const normalizedScenarios = (Array.isArray(sResp?.data?.scenarios) ? sResp.data.scenarios : [])
          .map((s, si) => ({
            id: s?.id || `ai_s_${si + 1}`,
            prompt: s?.scenario || s?.prompt || `Scenario not available`,
            traitsHint: (() => {
              const sourceOptions = Array.isArray(s?.choices) ? s.choices : Array.isArray(s?.options) ? s.options : [];
              const firstChoice = sourceOptions[0] || null;
              const map = firstChoice?.traitMap;
              return map && typeof map === "object" ? map : {};
            })()
          }))
          .filter((s) => String(s.prompt || "").trim().length > 0);

        if (normalizedQuestions.length >= 5) setAiPhase2Pool(normalizedQuestions);
        if (normalizedScenarios.length >= 4) setAiPhase3Pool(normalizedScenarios);
      } catch {
        // Keep static pools as fallback.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [stage, selectedCareerId, analysis, aiPhase2Pool.length, aiPhase3Pool.length]);

  function applyDirectCareerChoice(careerId) {
    const catalog = careerCatalog;
    const chosen = catalog.find((c) => c.id === careerId);
    const stream = chosen?.subjectStream || "General";
    const sameStream = catalog.filter((c) => c.id !== careerId && c.subjectStream === stream);
    const rest = catalog.filter((c) => c.id !== careerId && !sameStream.some((s) => s.id === c.id));
    const fillers = [...sameStream, ...rest].slice(0, 2);

    const ranked = [
      {
        careerId,
        careerName: chosen?.name || careerId,
        subjectStream: stream,
        matchPercent: 100,
        confidence: 100,
        whyMatches: { matchedTags: [], matchedTraits: [] },
        whySummary: "You selected this career directly — scoring steps were skipped.",
        signalBreakdown: {
          phase1Score: null,
          phase2Score: null,
          phase3Score: null,
          phase1InterestScore: 0,
          phase2SignalUsed: false,
          phase3SignalUsed: false,
          weightsUsed: { w1: 0, w2: 0, w3: 0 },
          directChoice: true
        },
        strengthTraits: [],
        weakAreas: []
      },
      ...fillers.map((c, i) => ({
        careerId: c.id,
        careerName: c.name,
        subjectStream: c.subjectStream,
        matchPercent: Math.max(28, 58 - i * 14),
        confidence: Math.max(28, 58 - i * 14),
        whyMatches: { matchedTags: [c.subjectStream], matchedTraits: [] },
        whySummary: `Also listed for comparison (${c.subjectStream} stream).`,
        signalBreakdown: {
          phase1Score: null,
          phase2Score: null,
          phase3Score: null,
          phase1InterestScore: 0,
          phase2SignalUsed: false,
          phase3SignalUsed: false,
          weightsUsed: { w1: 0, w2: 0, w3: 0 },
          directChoice: true
        },
        strengthTraits: [],
        weakAreas: []
      }))
    ];

    const analysis = {
      interestDistribution: { labels: [chosen?.name || careerId], values: [100] },
      subjectStreamSuggestion: stream,
      ranked,
      personalityTraits: [],
      phase3Analysis: {
        personalityType: "Not assessed",
        interestDomain: stream,
        problemSolvingStyle: "Not assessed",
        keywords: []
      },
      learningStyle: "Not assessed (direct choice)",
      strengths: [],
      weaknesses: [],
      analysisMeta: {
        skipped: { phase2: true, phase3: true },
        totalCareers: catalog.length,
        directCareerChoice: true
      }
    };

    setSkipped({ phase2: true, phase3: true });
    setAnalysis(analysis);
    setSelectedCareerId(careerId);
    setSelectedCareerIdGlobal(careerId);
    setOnboardingComplete(true);
    setKnowCareerOpen(false);
    setCareerAnalysisFromDirectChoice(analysis);
    setStage("results");
  }

  async function runAnalysis(skippedPatch = {}) {
    setLoading(true);
    setError("");
    try {
      const tags = phase1Selections.length ? phase1Selections : [];
      const normalizedPhase1 = tags.map((roleTag) => {
        const role = PHASE1_IMAGE_POOL.find((x) => x.tag === roleTag);
        if (!role) return { roleTag, scoringTag: "general", careerId: null, interestTags: [] };
        return {
          roleTag,
          careerId: role.careerId || null,
          scoringTag: role.scoringTag || "general",
          interestTags: Array.isArray(role.interestTags) ? [...role.interestTags] : []
        };
      });
      const phase2Payload = phase2Questions.map((q) => {
        const r = phase2Responses[q.id] || {};
        return {
          questionId: q.id,
          selectedOptionId: r.selectedOptionId || null,
          freeText: r.freeText || "",
          selectedOptionTraits: r.selectedOptionTraits || {}
        };
      });
      const phase3Payload = phase3Scenarios.map((s) => {
        return {
          scenarioId: s.id,
          traitsHint: s.traitsHint || {},
          text: phase3Responses[s.id] || ""
        };
      });

      const latestAnalysis = await analyzeCareerTest({
        phase1ImageSelections: normalizedPhase1.length ? normalizedPhase1 : [{ roleTag: null, scoringTag: "general", careerId: null, interestTags: [] }],
        phase2Responses: phase2Payload,
        phase3Responses: phase3Payload,
        skipped: { ...(skipped || {}), ...(skippedPatch || {}) }
      });
      if (!latestAnalysis) throw new Error("No analysis returned");
      setAnalysis(latestAnalysis);
      const nextCareerId = latestAnalysis?.ranked?.find((r) => Boolean(r?.careerId))?.careerId || null;
      setSelectedCareerId(nextCareerId);
      setSelectedCareerIdGlobal(nextCareerId);
      // Onboarding gate: allow the rest of the app after results render.
      setOnboardingComplete(true);
      setStage("results");
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  async function generateSystemTasks() {
    if (!selectedCareerId) {
      setError("Career is not available yet. Please retake test and try again.");
      return;
    }
    setGeneratingTasks(true);
    setError("");
    try {
      const grade = Number(taskSetup.grade);
      const availableTimePerDay = clamp(Number(taskSetup.availableTimePerDay), 15, 240);
      const resp = await generateCareerTasks({
        careerId: selectedCareerId,
        grade,
        availableTimePerDay,
        subjectStream: analysis?.subjectStreamSuggestion
      });
      onTasksReady?.({ mode: "system", planId: resp?.plan?.id || resp?.data?.plan?.id });
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setGeneratingTasks(false);
    }
  }

  function handleCreateOwnTasks() {
    const subjectStream = analysis?.subjectStreamSuggestion;
    activateCareerOwnTasks({ subjectStream }).finally(() => {
      onTasksReady?.({ mode: "own" });
    });
  }

  function retake() {
    setOnboardingComplete(false);
    setStage("phase1");
    setPhase1Index(0);
    setPhase1Selections([]);
    setPhase2Index(0);
    setPhase2Responses({});
    setPhase3Index(0);
    setPhase3Scenarios([]);
    setPhase3Responses({});
    setSkipped({ phase2: false, phase3: false });
    setAnalysis(null);
    setSelectedCareerId(null);
    setSelectedCareerIdGlobal(null);
    setLoading(false);
    setError("");
    setShowTaskSetup(false);
    setGeneratingTasks(false);
    setKnowCareerOpen(false);
    setCatalogError("");
    retakeCareerTest();
  }

  function continuePhase1() {
    if (!canContinuePhase1 || loading) return;
    if (phase1Index < PHASE1_TOTAL - 1) {
      setPhase1Index((i) => i + 1);
    } else {
      setStage("phase2");
      setPhase2Index(0);
    }
  }

  function continuePhase2() {
    if (!canContinuePhase2 || loading) return;
    if (phase2Index < PHASE2_TOTAL - 1) {
      setPhase2Index((i) => i + 1);
    } else {
      // Build phase 3 scenario order based on the user's phase 2 signals.
      const answers = phase2Questions.map((q) => ({
        questionId: q.id,
        selectedOptionTraits: phase2Responses[q.id]?.selectedOptionTraits || {}
      }));
      const traitsVec = deriveTraitsFromPhase2Local(answers);
      const sourcePool = aiPhase3Pool.length ? aiPhase3Pool : PHASE3_SCENARIO_POOL;
      const seq = pickScenarioSequenceFromPool(sourcePool, traitsVec, phase3Seed, PHASE3_TOTAL);
      setPhase3Scenarios(seq);
      setPhase3Index(0);
      setPhase3Responses({});
      setStage("phase3");
    }
  }

  function continuePhase3() {
    if (!canContinuePhase3 || loading) return;
    const lastIndex = Math.max(0, (Array.isArray(phase3Scenarios) ? phase3Scenarios.length : PHASE3_TOTAL) - 1);
    if (phase3Index < lastIndex) {
      setPhase3Index((i) => i + 1);
    } else {
      runAnalysis();
    }
  }


  function skipPhase2() {
    if (loading) return;
    const answers = phase2Questions.map((q) => ({
      questionId: q.id,
      selectedOptionTraits: phase2Responses[q.id]?.selectedOptionTraits || {}
    }));
    const traitsVec = deriveTraitsFromPhase2Local(answers);
    const sourcePool = aiPhase3Pool.length ? aiPhase3Pool : PHASE3_SCENARIO_POOL;
    const seq = pickScenarioSequenceFromPool(sourcePool, traitsVec, phase3Seed, PHASE3_TOTAL);
    setPhase3Scenarios(seq);
    setPhase3Index(0);
    setPhase3Responses({});
    setSkipped((prev) => ({ ...prev, phase2: true }));
    setStage("phase3");
  }

  function skipPhase3() {
    if (loading) return;
    setSkipped((prev) => ({ ...prev, phase3: true }));
    runAnalysis({ phase3: true });
  }

  return (
    <div className="discoveryStage stage-enter">
      <div className="onboardingCard discoveryCard" style={{ width: "100%", padding: 26 }}>
        <div className="discoveryTopRow">
          <div>
            <p className="eyebrow" style={{ marginBottom: 10 }}>
              Career Discovery Test
            </p>
            <h2 style={{ margin: 0, fontSize: 20 }}>
              {stage === "phase1" ? "Which of these careers excites you?" : "Your answers shape your recommendations"}
            </h2>
            <p className="subtle" style={{ marginTop: 6 }}>
              {stage === "phase1" ? "Pick one that looks most interesting to you." : "Answer the next prompts to refine your match."}
              {loading ? " • analyzing" : ""}
            </p>
          </div>
          <div className="discoveryStepPill" aria-label={`Step ${topStepNum} of ${TOP_STEPS}`}>
            Step {topStepNum}/{TOP_STEPS}
          </div>
        </div>

        {stage === "phase1" && (
          <CareerPhase1Images
            options={phase1Round}
            selectedTag={phase1SelectedTag}
            onSelect={(tag) => {
              setPhase1Selections((prev) => {
                const next = [...prev];
                next[phase1Index] = tag;
                return next;
              });
            }}
          />
        )}

        {stage === "phase1" && (
          <div className="phase1BottomRow">
            <div className="phase1QuestionCounter">
              Question {phase1Index + 1} of {PHASE1_TOTAL}
            </div>
            <div className="phase1Dots" aria-hidden="true">
              {Array.from({ length: PHASE1_TOTAL }).map((_, i) => (
                <span key={i} className={`dot ${i === phase1Index ? "active" : ""}`} />
              ))}
            </div>
            <button
              className="btn primary nextPill"
              type="button"
              disabled={loading || !canContinuePhase1}
              onClick={continuePhase1}
            >
              Next
            </button>
          </div>
        )}

        {stage === "phase2" && phase2Question && (
          <CareerPhase2Questions
            question={phase2Question}
            value={currentPhase2Value}
            onChange={(next) => {
              // Preserve traits for local scenario ordering.
              const opt = phase2Question.options?.find((o) => o.id === next.selectedOptionId) || null;
              const selectedOptionTraits = opt?.traits ? { ...opt.traits } : {};
              setPhase2Responses((prev) => ({
                ...(prev || {}),
                [phase2Question.id]: {
                  ...(prev[phase2Question.id] || {}),
                  selectedOptionId: next.selectedOptionId || null,
                  freeText: next.freeText || "",
                  selectedOptionTraits
                }
              }));
            }}
          />
        )}

        {stage === "phase3" && phase3Scenario && (
          <CareerPhase3Scenarios
            scenario={phase3Scenario}
            value={phase3Text}
            minWords={PHASE3_MIN_WORDS}
            maxWords={PHASE3_MAX_WORDS}
            validation={phase3Validation}
            onChange={(txt) => {
              setPhase3Responses((prev) => ({
                ...(prev || {}),
                [phase3Scenario.id]: txt
              }));
            }}
          />
        )}

        {stage === "results" && analysis && (
          <>
            <CareerResultsDashboard
              ranked={analysis.ranked}
              subjectStreamSuggestion={analysis.subjectStreamSuggestion}
              interestDistribution={analysis.interestDistribution}
              personalityTraits={analysis.personalityTraits}
              phase3Analysis={analysis.phase3Analysis}
              learningStyle={analysis.learningStyle}
              strengths={analysis.strengths}
              weaknesses={analysis.weaknesses}
              selectedCareerId={selectedCareerId}
              onSelectCareer={(id) => {
                setSelectedCareerId(id);
                setSelectedCareerIdGlobal(id);
              }}
              onRetake={retake}
              onGenerateTasks={() => {
                setShowTaskSetup(true);
                const el = document.getElementById("careerTaskSetup");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onCreateOwnTasks={handleCreateOwnTasks}
              generating={generatingTasks}
            />

            {showTaskSetup ? (
              <div id="careerTaskSetup" className="boxCard" style={{ marginTop: 14 }}>
                <div className="boxTitle">Set your learning plan</div>
                <div className="twoCol">
                  <div>
                    <div className="hint" style={{ marginBottom: 8 }}>
                      Class
                    </div>
                    <div className="pillRow wrap">
                      {[10, 11, 12].map((g) => (
                        <button
                          key={g}
                          type="button"
                          className={taskSetup.grade === g ? "pill active" : "pill"}
                          onClick={() => setTaskSetup((p) => ({ ...p, grade: g }))}
                        >
                          Class {g}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="hint" style={{ marginBottom: 8 }}>
                      Time per day (minutes)
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={240}
                      step={15}
                      value={taskSetup.availableTimePerDay}
                      onChange={(e) => setTaskSetup((p) => ({ ...p, availableTimePerDay: Number(e.target.value) }))}
                    />
                    <p className="subtle" style={{ margin: "8px 0 0" }}>
                      {taskSetup.availableTimePerDay} minutes/day
                    </p>
                  </div>
                </div>

                <div className="stepActions" style={{ marginTop: 12 }}>
                  <button
                    className="btn primary"
                    type="button"
                    disabled={generatingTasks || !selectedCareerId}
                    onClick={generateSystemTasks}
                  >
                    {generatingTasks ? "Generating tasks..." : "Generate system tasks"}
                  </button>
                  <button className="btn ghost" type="button" disabled={generatingTasks} onClick={() => setShowTaskSetup(false)}>
                    Back
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}

        {error ? <div className="error">{error}</div> : null}

        {stage !== "results" && stage !== "phase1" && (
          <>
            <div className="stepActions" style={{ marginTop: 18 }}>
              <button
                className="btn ghost"
                type="button"
                disabled={loading}
                onClick={() => {
                  if (loading) return;
                  if (stage === "phase1") {
                    setPhase1Index((i) => Math.max(0, i - 1));
                  } else if (stage === "phase2") {
                    setStage("phase1");
                    setPhase1Index(PHASE1_TOTAL - 1);
                    setPhase2Index((i) => Math.max(0, i - 1));
                  } else if (stage === "phase3") {
                    setStage("phase2");
                    setPhase2Index(PHASE2_TOTAL - 1);
                    setPhase3Index((i) => Math.max(0, i - 1));
                  }
                }}
              >
                Back
              </button>

              {stage === "phase2" && (
                <>
                  <button className="btn ghost" type="button" disabled={loading} onClick={skipPhase2}>
                    Skip
                  </button>
                  <button
                    className="btn ghost"
                    type="button"
                    disabled={loading}
                    onClick={() => setKnowCareerOpen((v) => !v)}
                  >
                    I already know my career
                  </button>
                  <button className="btn primary" type="button" disabled={loading || !canContinuePhase2} onClick={continuePhase2}>
                    Continue
                  </button>
                </>
              )}
              {stage === "phase3" && (
                <>
                  <button className="btn ghost" type="button" disabled={loading} onClick={skipPhase3}>
                    Skip
                  </button>
                  <button className="btn primary" type="button" disabled={loading || !canContinuePhase3} onClick={continuePhase3}>
                    {phase3Index < PHASE3_TOTAL - 1 ? "Next scenario" : loading ? "Analyzing..." : "Finish & See Results"}
                  </button>
                </>
              )}
            </div>
            {stage === "phase2" && knowCareerOpen ? (
              <div style={{ marginTop: 14, maxWidth: 420 }}>
                <label className="hint" htmlFor="know-career-select" style={{ display: "block", marginBottom: 6 }}>
                  Choose your career
                </label>
                <select
                  id="know-career-select"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,.12)",
                    background: "rgba(0,0,0,.2)",
                    color: "inherit"
                  }}
                  defaultValue=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (!id) return;
                    applyDirectCareerChoice(id);
                    e.target.value = "";
                  }}
                >
                  <option value="">Select a career…</option>
                  {careerCatalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {catalogError ? <div className="error" style={{ marginTop: 8 }}>{catalogError}</div> : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

