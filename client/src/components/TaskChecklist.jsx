export default function TaskChecklist({ tasks, completionStatus, onToggle }) {
  if (!tasks || tasks.length === 0) return <p className="hint">Generate a plan to see tasks.</p>;
  return (
    <div className="list">
      {tasks.map((t) => (
        <label className={completionStatus?.[t.id] ? "item done" : "item"} key={t.id}>
          <input
            className="taskCheck"
            type="checkbox"
            checked={Boolean(completionStatus?.[t.id])}
            onChange={(e) => onToggle(t.id, e.target.checked)}
          />
          <div className="taskContent">
            <div className="title">{t.title}</div>
            <div className="meta">
              <span className="badge">{t.category}</span>
              <span className="badge">Difficulty {t.difficulty}</span>
              <span className="badge">{t.estimatedTime} min</span>
            </div>
          </div>
        </label>
      ))}
    </div>
  );
}
