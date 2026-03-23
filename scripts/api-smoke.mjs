const API = process.env.API_BASE_URL || "http://127.0.0.1:4000";

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} failed: ${res.status} ${JSON.stringify(body)}`);
  return body;
}

async function main() {
  const userId = `smoke_${Date.now().toString(16)}`;
  const profile = {
    id: userId,
    grade: 11,
    interests: ["coding", "design"],
    goal: "job",
    availableTimePerDay: 90,
    preferredDays: 6,
    behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 }
  };

  const health = await request("/health");
  const plan = await request("/generate-plan", { method: "POST", body: JSON.stringify({ user: profile }) });
  const roadmap = await request(`/roadmap?userId=${encodeURIComponent(userId)}`);
  const progressBefore = await request(`/progress?userId=${encodeURIComponent(userId)}`);
  const planId = plan.data.plan.id;
  const taskId = plan.data.plan.tasks[0];
  const progressAfter = await request("/progress/update", {
    method: "POST",
    body: JSON.stringify({ userId, planId, taskId, completed: true })
  });

  const summary = {
    healthOk: Boolean(health?.data?.ok),
    generatedTasks: plan.data.daily.tasks.length,
    weeklyDays: plan.data.weekly.length,
    roadmapUserMatch: roadmap.data.userId === userId,
    historyBefore: progressBefore.data.history.length,
    historyAfter: progressAfter.data.progress.history.length
  };

  // eslint-disable-next-line no-console
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err.message);
  process.exit(1);
});
