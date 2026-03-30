const API = process.env.API_BASE_URL || "http://127.0.0.1:4000";

async function request(path, { headers = {}, ...options } = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
    ...options,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} failed: ${res.status} ${JSON.stringify(body)}`);
  return body;
}

async function main() {
  const pass = "demo1234";
  const email = `smoke_${Date.now().toString(16)}@example.com`;

  const health = await request("/health");

  const signup = await request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name: "Smoke", email, password: pass }),
  });
  const token = signup?.data?.token;
  const userId = signup?.data?.user?.id;
  if (!token || !userId) throw new Error("auth signup failed; token/userId missing");

  // Career test analysis
  const analyze = await request("/career/test/analyze", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      phase1ImageSelections: ["engineering", "design", "business", "healthcare", "research", "media", "general"],
      phase2Responses: [
        {
          questionId: "q_free_time",
          selectedOptionId: "machines_build",
          freeText: "I enjoy building and fixing things. I like structured thinking and learning from data.",
          selectedOptionTraits: { machines: 3, analysis: 2, structure: 1 }
        },
        {
          questionId: "q_work_style",
          selectedOptionId: "ideas",
          freeText: "I want to create and write ideas. I also enjoy sharing what I learn.",
          selectedOptionTraits: { ideas: 3, creativity: 3 }
        },
        {
          questionId: "q_problem_create",
          selectedOptionId: "both",
          freeText: "I combine analyzing with experimenting and improving as I go.",
          selectedOptionTraits: { analysis: 2, ideas: 2, experiments: 2, structure: 1 }
        }
      ],
      phase3Responses: [
        {
          scenarioId: "sc_problem",
          traitsHint: { analysis: 2, structure: 2, experiments: 1 },
          text: "I would break the problem into smaller pieces, write hypotheses, and create a plan with clear checkpoints. Then I would prototype a solution and validate it with evidence, iterating based on what I learn."
        }
      ],
      skipped: { phase2: false, phase3: false }
    }),
  });

  const latestAnalysis = analyze?.data?.latestAnalysis;
  if (!latestAnalysis?.ranked?.length) throw new Error("career analyze did not return ranked matches");

  const careerLib = await request("/career/library", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!Array.isArray(careerLib?.data) || careerLib.data.length < 2) throw new Error("career library catalog missing or too small");

  const topCareerId = latestAnalysis.ranked[0].careerId;
  const subjectStream = latestAnalysis.subjectStreamSuggestion;

  // Generate career-aligned tasks + plan
  const gen = await request("/career/tasks/generate", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      careerId: topCareerId,
      grade: 11,
      availableTimePerDay: 90,
      subjectStream,
    }),
  });

  const planId = gen?.data?.plan?.id;
  const tasks = gen?.data?.tasks || [];
  if (!planId || tasks.length === 0) throw new Error("career tasks generation failed");

  const portfolioTask = tasks.find((t) => t.portfolioArtifact) || tasks[tasks.length - 1];
  if (!portfolioTask) throw new Error("portfolioTask not found");

  // Validate sequential unlock using the first task in the queue.
  const firstMission = tasks.find((t) => t.sequenceIndex === 0) || tasks[0];
  const expectedNext = tasks.find((t) => t.sequenceIndex === 1) || null;

  const progressBefore = await request(`/progress?userId=${encodeURIComponent(userId)}`);
  await request("/progress/update", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      userId,
      planId,
      taskId: firstMission.id,
      completed: true
    })
  });

  const advance = await request("/career/tasks/advance", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      planId,
      completedTaskId: firstMission.id
    })
  });

  const tasksAfterAdvance = await request("/tasks", { headers: { Authorization: `Bearer ${token}` } });
  const nextUnlocked = tasksAfterAdvance?.data?.find((t) => t.id === advance?.data?.unlockedTaskId) || null;

  // Also validate portfolio artifact creation by completing any portfolio-marked task.
  await request("/progress/update", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      userId,
      planId,
      taskId: portfolioTask.id,
      completed: true
    })
  });

  const progressAfter = await request(`/progress?userId=${encodeURIComponent(userId)}`);

  const portfolio = await request("/portfolio", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  const summary = {
    healthOk: Boolean(health?.data?.ok),
    topCareerId,
    generatedTasks: tasks.length,
    historyBefore: progressBefore.data?.history?.length || 0,
    historyAfter: progressAfter.data?.history?.length || 0,
    unlockedTaskId: advance?.data?.unlockedTaskId || null,
    expectedNextTaskId: expectedNext?.id || null,
    nextTaskIsUnlocked: Boolean(nextUnlocked?.isUnlocked),
    portfolioArtifacts: Array.isArray(portfolio?.data) ? portfolio.data.length : 0,
    portfolioIncludesPortfolioTask: Array.isArray(portfolio?.data)
      ? portfolio.data.some((p) => p.taskId === portfolioTask.id)
      : false,
  };

  // eslint-disable-next-line no-console
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err.message);
  process.exit(1);
});
