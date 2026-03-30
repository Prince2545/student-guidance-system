import { useGuidanceStore } from "../store/useGuidanceStore.js";

export default function ProgressAnalytics() {
  const progress = useGuidanceStore((s) => s.progress);
  const tasks = useGuidanceStore((s) => s.tasks);
  const selectedCareerId = useGuidanceStore((s) => s.selectedCareerId);

  if (!progress) return <p className="hint">Generate a plan, then complete tasks to see analytics.</p>;

  const bm = progress.behaviorMetrics || {};
  const careerTasks = selectedCareerId ? (tasks || []).filter((t) => t.careerId === selectedCareerId) : (tasks || []);
  const completedTasks = careerTasks.filter((t) => t.status === "completed");
  const totalTasksCount = careerTasks.length;

  const history = progress.history || [];
  const week7 = computeWindow7(history, 0);
  const week7Prev = computeWindow7(history, -7);

  const totalMinutes = completedTasks.reduce((sum, t) => sum + Number(t.estimatedTime || 0), 0);
  const totalHours = totalMinutes / 60;

  const tierRank = { beginner: 1, intermediate: 2, advanced: 3 };
  const tierLabel = (() => {
    const tiers = completedTasks.map((t) => t.difficultyTier).filter(Boolean);
    if (!tiers.length) return "—";
    const best = tiers.slice().sort((a, b) => (tierRank[a] || 0) - (tierRank[b] || 0)).slice(-1)[0];
    return String(best).charAt(0).toUpperCase() + String(best).slice(1);
  })();

  const insight = (() => {
    const last = week7.totalCompleted;
    const prev = week7Prev.totalCompleted;
    if (last === 0) return "Complete one mission this week to unlock your next improvements.";
    if (prev === 0) return "You started a strong streak of learning habits.";
    if (last > prev) return "You improved consistency this week.";
    if (last === prev) return "Steady progress. Keep the momentum going.";
    return "Even small wins build skill. Try again tomorrow.";
  })();

  const streakHistory7 = computeStreakHistory(history, 7);

  return (
    <div>
      <h2>Progress</h2>
      <p className="subtle" style={{ marginTop: 6 }}>
        Total missions: <b>{totalTasksCount}</b>
      </p>

      <section className="kpi four">
        <article className="box"><div className="t">Total Hours</div><div className="v">{totalHours.toFixed(1)}</div></article>
        <article className="box"><div className="t">Streak</div><div className="v">{bm.streak || 0}</div></article>
        <article className="box"><div className="t">Consistency</div><div className="v">{bm.consistencyScore || 0}</div></article>
        <article className="box"><div className="t">This Week</div><div className="v">{week7.totalCompleted}</div></article>
      </section>

      <section className="twoCol" style={{ marginTop: 14 }}>
        <article className="boxCard">
          <div className="boxTitle">Weekly Activity</div>
          <p className="subtle" style={{ marginTop: 6 }}>Completed missions per day (last 7 days).</p>
          <div style={{ marginTop: 12, display: "flex", alignItems: "flex-end", gap: 10, height: 170 }}>
            {(() => {
              const max = Math.max(1, ...week7.days.map((d) => d.count));
              return week7.days.map((d) => {
                const h = Math.round((d.count / max) * 100);
                return (
                  <div key={d.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        borderRadius: 12,
                        border: "1px solid rgba(255,255,255,.08)",
                        background: "rgba(110,168,254,.06)",
                        position: "relative",
                        overflow: "hidden"
                      }}
                    >
                      <div
                        style={{
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          height: `${h}%`,
                          background: "linear-gradient(180deg, rgba(45,212,191,.65), rgba(110,168,254,.25))"
                        }}
                      />
                    </div>
                    <div style={{ marginTop: 8, color: "var(--muted)", fontSize: 12, fontWeight: 800 }}>{d.date.slice(5)}</div>
                  </div>
                );
              });
            })()}
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="subtle" style={{ marginBottom: 6 }}>Streak history (last 7 days)</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {streakHistory7.map((d) => (
                <span
                  key={d.date}
                  className="badge"
                  style={{
                    borderColor: d.streak > 0 ? "rgba(45,212,191,.45)" : "rgba(255,255,255,.12)",
                    background: d.streak > 0 ? "rgba(45,212,191,.10)" : "rgba(255,255,255,.03)"
                  }}
                >
                  {d.date.slice(5)}: {d.streak}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="boxCard">
          <div className="boxTitle">Skill Progression</div>
          <p className="hint" style={{ marginTop: 10 }}>
            Current level: <b>{tierLabel}</b>
          </p>
          <p className="subtle" style={{ marginTop: 10 }}>
            This is based on the highest difficulty tier you completed.
          </p>

          <div style={{ marginTop: 12 }}>
            <div className="subtle" style={{ marginBottom: 6 }}>Motivation</div>
            <div className="box" style={{ borderRadius: 14, padding: 12, background: "rgba(11,19,38,.35)" }}>
              <div style={{ fontWeight: 900 }}>{insight}</div>
              <div className="subtle" style={{ marginTop: 6 }}>Upload proof, then mark completion.</div>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

function toLocalYMD(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// offsetDays = 0 means "today..today-6", offsetDays = -7 means "prev week..prev week-6"
function computeWindow7(history, offsetDays) {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() + offsetDays - 6);
  const dates = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toLocalYMD(d);
  });

  const days = dates.map((date) => {
    const item = history.find((h) => h.date === date);
    const count = item?.completedTaskIds?.length ? item.completedTaskIds.length : 0;
    return { date, count };
  });
  const totalCompleted = days.reduce((sum, d) => sum + d.count, 0);
  return { days, totalCompleted };
}

function nextLocalYMD(ymd) {
  const d = new Date(`${ymd}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return toLocalYMD(d);
}

function computeStreakHistory(history, windowDays = 7) {
  const histByDate = new Map((history || []).map((h) => [h.date, h]));
  const now = new Date();
  const dates = Array.from({ length: windowDays }).map((_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (windowDays - 1 - i));
    return toLocalYMD(d);
  });

  let streak = 0;
  let prevCompletedYMD = null;
  return dates.map((date) => {
    const item = histByDate.get(date);
    const completed = Boolean(item?.completedTaskIds?.length);
    if (!completed) {
      streak = 0;
      prevCompletedYMD = null;
      return { date, streak };
    }

    if (prevCompletedYMD && nextLocalYMD(prevCompletedYMD) === date) streak += 1;
    else streak = 1;
    prevCompletedYMD = date;
    return { date, streak };
  });
}
