import { useGuidanceStore } from "../store/useGuidanceStore.js";

export default function WeeklyPlan() {
  const weekly = useGuidanceStore((s) => s.weekly);
  const projects = useGuidanceStore((s) => s.projects);
  return (
    <div>
      <h2>This Week</h2>
      {!weekly ? (
        <p className="hint">Generate a plan to see the weekly schedule.</p>
      ) : (
        <div className="twoCol">
          {weekly.map((d) => (
            <div key={d.dayIndex} className="boxCard">
              <div className="boxTitle">Day {d.dayIndex + 1}</div>
              <div className="hint">Tasks: {d.tasks.length} | Planned: {d.usedMinutes} min</div>
              <ul className="cleanList">
                {d.tasks.map((tid) => (
                  <li key={tid}><span className="dot" /> {tid.replaceAll("_", " ")}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <h3>Suggested Projects</h3>
      <div className="list">
        {(projects || []).map((p) => (
          <div key={p.id} className="itemRow projectCard">
            <div className="title">{p.title}</div>
            <div className="hint">Deliverable: {p.deliverable}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
