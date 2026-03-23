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
      <pre className="code">{JSON.stringify(data.measurableOutcomes, null, 2)}</pre>
    </div>
  );
}

export default function Roadmap() {
  const roadmap = useGuidanceStore((s) => s.roadmap);
  if (!roadmap) return <p className="hint">Generate a plan to load roadmap.</p>;
  return (
    <div>
      <h2>Roadmap</h2>
      <div className="threeCol">
        <Section data={roadmap.oneWeek} />
        <Section data={roadmap.oneMonth} />
        <Section data={roadmap.threeMonths} />
      </div>
    </div>
  );
}
