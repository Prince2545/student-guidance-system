import { useGuidanceStore } from "../store/useGuidanceStore.js";

function Section({ data }) {
  return (
    <div className="boxCard">
      <div className="boxTitle">{data.title}</div>
      <b>Milestones</b>
      <ul>{data.milestones.map((m, i) => <li key={i}>{m}</li>)}</ul>
      <b>Deliverables</b>
      <ul>{data.deliverables.map((d, i) => <li key={i}>{d}</li>)}</ul>
      <b>Measurable outcomes</b>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {data.measurableOutcomes
          ? Object.entries(data.measurableOutcomes).slice(0, 6).map(([k, v]) => (
            <span key={k} className="badge">
              {k}: <b>{String(v)}</b>
            </span>
          ))
          : null}
      </div>
    </div>
  );
}

export default function Roadmap() {
  const roadmap = useGuidanceStore((s) => s.roadmap);
  if (!roadmap) return <p className="hint">Generate a plan to load roadmap.</p>;
  const summary = roadmap.summary || null;
  return (
    <div>
      <h2>Roadmap</h2>
      {summary ? (
        <p className="hint">
          Focus: <b>{summary.focus}</b> • Current streak: <b>{summary.currentStreak}</b> • Next: <b>{summary.nextMilestone}</b>
        </p>
      ) : null}
      <div className="threeCol">
        <Section data={roadmap.oneWeek} />
        <Section data={roadmap.oneMonth} />
        <Section data={roadmap.threeMonths} />
      </div>
    </div>
  );
}
