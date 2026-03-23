import { useGuidanceStore } from "../store/useGuidanceStore.js";

export default function ProgressAnalytics() {
  const progress = useGuidanceStore((s) => s.progress);
  if (!progress) return <p className="hint">Generate a plan, then complete tasks to see analytics.</p>;
  const bm = progress.behaviorMetrics || {};
  return (
    <div>
      <h2>Progress Analytics</h2>
      <div className="kpi">
        <div className="box"><div className="t">Completion rate</div><div className="v">{Math.round((bm.completionRate || 0) * 100)}%</div></div>
        <div className="box"><div className="t">Streak</div><div className="v">{bm.streak || 0}</div></div>
        <div className="box"><div className="t">Consistency score</div><div className="v">{bm.consistencyScore || 0}</div></div>
      </div>
      <div className="progress large"><div style={{ width: `${Math.round((bm.completionRate || 0) * 100)}%` }} /></div>
      <h3>Recent days</h3>
      <div className="list">
        {(progress.history || []).slice(-7).reverse().map((d) => (
          <div key={d.date} className="itemRow">
            <div className="title">{d.date}</div>
            <div className="hint">Completed tasks: {d.completedTaskIds.length}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
