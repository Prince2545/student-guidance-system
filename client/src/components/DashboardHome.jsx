import { useMemo } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";
import PieChart from "./PieChart.jsx";
import ContributionGrid from "./ContributionGrid.jsx";
import { useNavigate } from "react-router-dom";

export default function DashboardHome() {
  const profile = useGuidanceStore((s) => s.profile);
  const tasks = useGuidanceStore((s) => s.tasks);
  const selectedCareerId = useGuidanceStore((s) => s.selectedCareerId);
  const daily = useGuidanceStore((s) => s.daily);
  const progress = useGuidanceStore((s) => s.progress);
  const roadmap = useGuidanceStore((s) => s.roadmap);
  const retakeCareerTestAndClearLocal = useGuidanceStore((s) => s.retakeCareerTestAndClearLocal);
  const navigate = useNavigate();

  const careerTasks = useMemo(() => {
    if (!selectedCareerId) return tasks;
    return (tasks || []).filter((t) => t.careerId === selectedCareerId);
  }, [tasks, selectedCareerId]);

  const stats = useMemo(() => {
    const completed = careerTasks.filter((t) => t.status === "completed").length;
    const pending = careerTasks.filter((t) => t.status !== "completed").length;
    const high = careerTasks.filter((t) => t.priority === "high" && t.status !== "completed").length;
    return { completed, pending, high };
  }, [careerTasks]);

  const todayMission = useMemo(() => {
    return careerTasks
      .filter((t) => t.isUnlocked && t.status !== "completed")
      .sort((a, b) => Number(a.sequenceIndex ?? 0) - Number(b.sequenceIndex ?? 0))[0];
  }, [careerTasks]);

  const last7Days = useMemo(() => {
    const toLocalYMD = (d) => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    };
    const now = new Date();
    const dates = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      return toLocalYMD(d);
    });
    const hist = progress?.history || [];
    return dates.map((date) => {
      const item = hist.find((h) => h.date === date);
      const count = item?.completedTaskIds?.length ? item.completedTaskIds.length : 0;
      return { date, count };
    });
  }, [progress]);

  const streak = progress?.behaviorMetrics?.streak || 0;

  const topTasks = useMemo(
    () =>
      [...careerTasks]
        .filter((t) => t.status !== "completed")
        .sort((a, b) => (a.priority > b.priority ? -1 : 1))
        .slice(0, 4),
    [careerTasks]
  );

  return (
    <div className="workspace">
      <h2>Dashboard</h2>
      <p className="hint">
        {profile ? `Class ${profile.grade} | Goal: ${profile.goal}` : "No profile loaded"} | Focus on high-impact tasks first.
      </p>
      <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          className="btn ghost"
          type="button"
          onClick={() => {
            retakeCareerTestAndClearLocal();
            navigate("/career-discovery");
          }}
        >
          Retake Career Test
        </button>
      </div>

      <section className="kpi four">
        <article className="box">
          <div className="t">Pending Tasks</div>
          <div className="v">{stats.pending}</div>
        </article>
        <article className="box">
          <div className="t">Completed</div>
          <div className="v">{stats.completed}</div>
        </article>
        <article className="box">
          <div className="t">High Priority</div>
          <div className="v">{stats.high}</div>
        </article>
        <article className="box">
          <div className="t">Today Minutes</div>
          <div className="v">{daily?.minutesUsed ?? 0}</div>
        </article>
      </section>

      <section className="twoCol" style={{ marginTop: 14 }}>
        <article className="boxCard">
          <div className="boxTitle">Completed vs Pending</div>
          <div style={{ marginTop: 10 }}>
            <PieChart labels={["Completed", "Pending"]} values={[stats.completed, stats.pending]} />
          </div>
        </article>

        <article className="boxCard">
          <div className="boxTitle">Last 7 Days Activity</div>
          {last7Days.every((d) => d.count === 0) ? (
            <p className="hint" style={{ marginTop: 10 }}>No activity yet.</p>
          ) : (
            <ContributionGrid days={last7Days} />
          )}
          <p className="subtle" style={{ marginTop: 10 }}>
            Completed days are highlighted; empty boxes represent missed days.
          </p>
        </article>
      </section>

      <section className="twoCol" style={{ marginTop: 14 }}>
        <article className="boxCard">
          <div className="boxTitle">Streak</div>
          <p className="hint" style={{ marginTop: 8 }}>
            Current streak: <b>{streak}</b> day{streak === 1 ? "" : "s"}
          </p>
          <p className="subtle" style={{ marginTop: 10 }}>
            Keep it going: streak only increases when you complete missions on consecutive calendar days.
          </p>
        </article>

        <article className="boxCard">
          <div className="boxTitle">Today Status</div>
          {todayMission ? (
            <>
              <p className="hint" style={{ marginTop: 10 }}>
                Mission unlocked: <b>{todayMission.title}</b>
              </p>
              <p className="subtle" style={{ marginTop: 8 }}>
                Estimated time: <b>{todayMission.estimatedTime} min</b> • Difficulty tier:{" "}
                <b>{todayMission.difficultyTier || todayMission.difficulty || "N/A"}</b>
              </p>
            </>
          ) : (
            <p className="hint" style={{ marginTop: 10 }}>Waiting for the next mission (new unlocks tomorrow).</p>
          )}
          <p className="subtle" style={{ marginTop: 10 }}>
            Consistency beats speed. Do the mission, upload proof, then mark complete.
          </p>
        </article>
      </section>

      <section className="twoCol" style={{ marginTop: 14 }}>
        <article className="boxCard">
          <div className="boxTitle">Priority Queue</div>
          {topTasks.length === 0 ? (
            <p className="hint" style={{ marginTop: 10 }}>No active tasks. Create one in Tasks workspace.</p>
          ) : (
            <ul className="cleanList" style={{ marginTop: 10 }}>
              {topTasks.map((t) => (
                <li key={t.id}>
                  <span className="dot" /> {t.title} <span className={`chipTag ${t.priority}`}>{t.priority}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="boxCard">
          <div className="boxTitle">Guidance Signals</div>
          <p className="hint" style={{ marginTop: 10 }}>Consistency Score: <b>{progress?.behaviorMetrics?.consistencyScore ?? 0}</b></p>
          <p className="hint">Completion Rate: <b>{Math.round((progress?.behaviorMetrics?.completionRate ?? 0) * 100)}%</b></p>
          <p className="subtle" style={{ marginTop: 10 }}>
            {roadmap ? "Your roadmap is ready for the next steps." : "Complete missions to generate a roadmap and insights."}
          </p>
        </article>
      </section>
    </div>
  );
}
