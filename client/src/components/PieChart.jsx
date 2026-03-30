function polarToCartesian(cx, cy, r, angleDeg) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} L ${cx} ${cy} Z`;
}

const COLORS = [
  "rgba(110,168,254,.75)",
  "rgba(45,212,191,.65)",
  "rgba(251,191,36,.65)",
  "rgba(251,113,133,.6)",
  "rgba(159,176,208,.55)",
];

export default function PieChart({ labels = [], values = [] }) {
  const total = values.reduce((sum, v) => sum + Number(v || 0), 0);
  const cx = 80;
  const cy = 80;
  const r = 62;

  if (!total || total <= 0) {
    return <p className="hint">No interest distribution available.</p>;
  }

  let startAngle = -90;
  const slices = values.map((v, i) => {
    const value = Number(v || 0);
    if (value <= 0) return null;

    const sliceAngle = (value / total) * 360;
    const endAngle = startAngle + sliceAngle;
    const d = describeArc(cx, cy, r, startAngle, endAngle);

    const slice = (
      <path key={`${labels[i] || i}`} d={d} fill={COLORS[i % COLORS.length]} stroke="rgba(255,255,255,.06)" />
    );

    startAngle = endAngle;
    return slice;
  });

  return (
    <div className="boxCard" style={{ padding: 12 }}>
      <div className="boxTitle">Interest distribution</div>
      <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Interest distribution pie chart">
        {slices}
        <circle cx={cx} cy={cy} r="28" fill="rgba(11,19,38,.9)" stroke="rgba(255,255,255,.06)" />
        <text x={cx} y={cy - 2} textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="800">
          {Math.round((values[0] || 0) ? (values[0] / total) * 100 : 0)}%
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill="var(--muted)" fontSize="11">
          peak signal
        </text>
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {labels.map((l, i) => {
          const pct = total ? (Number(values[i] || 0) / total) * 100 : 0;
          return (
            <span
              key={l}
              className="badge"
              style={{
                borderColor: "rgba(110,168,254,.35)",
              }}
            >
              {l}: {Math.round(pct)}%
            </span>
          );
        })}
      </div>
    </div>
  );
}

