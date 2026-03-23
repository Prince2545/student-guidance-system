import { useGuidanceStore } from "../store/useGuidanceStore.js";
import TaskChecklist from "./TaskChecklist.jsx";

export default function TodayPlan() {
  const daily = useGuidanceStore((s) => s.daily);
  const plan = useGuidanceStore((s) => s.plan);
  const toggleTask = useGuidanceStore((s) => s.toggleTask);
  const adaptive = useGuidanceStore((s) => s.adaptive);
  const tasks = daily?.tasks || [];
  const completionStatus = plan?.completionStatus || {};
  const done = tasks.filter((t) => completionStatus[t.id]).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <div>
      <h2>Today</h2>
      <div className="kpi">
        <div className="box"><div className="t">Total Tasks</div><div className="v">{tasks.length}</div></div>
        <div className="box"><div className="t">Completed</div><div className="v">{done}</div></div>
        <div className="box"><div className="t">Progress</div><div className="v">{pct}%</div></div>
      </div>
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <TaskChecklist tasks={tasks} completionStatus={completionStatus} onToggle={(id, c) => toggleTask(id, c)} />
      {adaptive && (
        <div className="insightCard">
          <p className="insightTitle">Adaptive Suggestion</p>
          <p className="hint">
            Target difficulty <b>{adaptive.targetDifficulty}</b> - {adaptive.note}
          </p>
        </div>
      )}
      <div className="hint">Planned effort: <b>{daily?.minutesUsed ?? 0} minutes</b></div>
    </div>
  );
}
