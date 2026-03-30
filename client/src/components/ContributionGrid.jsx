export default function ContributionGrid({ days = [] }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.max(1, days.length)}, minmax(0, 1fr))`,
          gap: 10,
          alignItems: "center"
        }}
      >
        {days.map((d) => {
          const completed = Number(d?.count ?? 0) > 0;
          return (
            <div key={d?.date || Math.random()} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div
                title={`${d?.date || ""} • ${completed ? `${d.count} completed` : "missed"}`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,.08)",
                  background: completed ? "rgba(45,212,191,.35)" : "rgba(255,255,255,.04)"
                }}
              />
              <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 900 }}>
                {(d?.date || "").slice(8)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

