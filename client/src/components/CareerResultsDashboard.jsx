import PieChart from "./PieChart.jsx";

export default function CareerResultsDashboard({
  ranked,
  subjectStreamSuggestion,
  interestDistribution,
  personalityTraits,
  phase3Analysis,
  learningStyle,
  strengths,
  weaknesses,
  selectedCareerId,
  onSelectCareer,
  onRetake,
  onGenerateTasks,
  onCreateOwnTasks,
  generating = false,
}) {
  return (
    <div className="stepPanel">
      <h2>Career discovery results</h2>
      <p className="hint">
        Suggested stream: <b>{subjectStreamSuggestion || "General"}</b>
      </p>

      {interestDistribution?.labels?.length ? (
        <div style={{ marginTop: 14 }}>
          <PieChart labels={interestDistribution.labels} values={interestDistribution.values} />
        </div>
      ) : null}

      <div className="twoCol" style={{ marginTop: 14 }}>
        <div className="boxCard">
          <div className="boxTitle">Personality signals</div>
          <p className="hint" style={{ marginTop: 6 }}>
            {Array.isArray(personalityTraits) && personalityTraits.length ? personalityTraits.join(" • ") : "Not enough signals yet."}
          </p>
          <p className="subtle" style={{ margin: "10px 0 0" }}>
            Learning style: <b>{learningStyle || "Balanced learner"}</b>
          </p>
          {phase3Analysis ? (
            <p className="subtle" style={{ margin: "8px 0 0" }}>
              Type: <b>{phase3Analysis.personalityType}</b> • Domain: <b>{phase3Analysis.interestDomain}</b> • Style:{" "}
              <b>{phase3Analysis.problemSolvingStyle}</b>
            </p>
          ) : null}
        </div>
        <div className="boxCard">
          <div className="boxTitle">Where you’ll shine</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {(strengths || []).slice(0, 4).map((s) => (
              <span key={s} className="badge" style={{ borderColor: "rgba(45,212,191,.45)" }}>
                {s}
              </span>
            ))}
            {!(strengths || []).length ? <span className="hint">Complete Phase 2/3 to refine.</span> : null}
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="subtle" style={{ marginBottom: 6 }}>
              Improve next:
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {(weaknesses || []).slice(0, 3).map((w) => (
                <span key={w} className="badge" style={{ borderColor: "rgba(244,114,182,.45)" }}>
                  {w}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section style={{ marginTop: 14 }}>
        <div className="boxTitle">Top 3 matches</div>
        <div className="taskGrid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {(ranked || []).map((r) => {
            const careerId = r?.careerId || null;
            const careerTitle = r?.title || r?.careerName || "Career Option";
            const stream = r?.stream || r?.subjectStream || "General";
            const confidence = Number(r?.confidence ?? r?.matchPercent ?? 0);
            const active = careerId === selectedCareerId;
            const whyTags = r?.whyMatches?.matchedTags || [];
            const whyTraits = r?.whyMatches?.matchedTraits || [];
            const sb = r?.signalBreakdown || {};
            const p1 = sb.phase1Score ?? sb.phase1InterestScore ?? 0;
            const p2Label = sb.directChoice ? "skipped (direct)" : sb.phase2SignalUsed && sb.phase2Score != null ? `${sb.phase2Score}%` : "skipped";
            const p3Label = sb.directChoice ? "skipped (direct)" : sb.phase3SignalUsed && sb.phase3Score != null ? `${sb.phase3Score}%` : "skipped";
            const whySentence =
              whyTraits.length
                ? `You lean toward ${whyTraits.slice(0, 2).join(" & ")} — and your signals point to ${whyTags[0] || "a strong fit"}.`
                : whyTags.length
                  ? `Your selected interests connect to ${whyTags[0]}.`
                  : "";
            return (
              <button
                key={careerId || careerTitle}
                type="button"
                className={`taskCard ${active ? "active" : ""}`}
                style={{
                  cursor: "pointer",
                  borderColor: active ? "rgba(110,168,254,.7)" : undefined,
                  background: active ? "rgba(110,168,254,.14)" : undefined,
                }}
                onClick={() => {
                  if (careerId) onSelectCareer(careerId);
                }}
              >
                <div className="taskHead">
                  <h4 style={{ margin: 0 }}>{careerTitle}</h4>
                  <span className="badge" style={{ fontSize: 12 }}>
                    {Number.isFinite(confidence) ? confidence : 0}% match
                  </span>
                </div>
                <p className="hint" style={{ margin: 0 }}>
                  Stream: <b>{stream}</b> • Confidence: <b>{Number.isFinite(confidence) ? confidence : 0}%</b>
                </p>
                <div style={{ marginTop: 8 }}>
                  <p className="subtle" style={{ margin: "0 0 6px" }}>
                    Why this matches
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {whyTags.slice(0, 3).map((t, i) => (
                      <span
                        key={`tag_${i}_${t}`}
                        className="badge"
                        style={{ borderColor: "rgba(110,168,254,.35)" }}
                      >
                        {t}
                      </span>
                    ))}
                    {whyTraits.slice(0, 3).map((t, i) => (
                      <span
                        key={`trait_${i}_${t}`}
                        className="badge"
                        style={{ borderColor: "rgba(45,212,191,.35)" }}
                      >
                        {t}
                      </span>
                    ))}
                    {!(r.whyMatches?.matchedTags?.length || r.whyMatches?.matchedTraits?.length) ? (
                      <span className="hint">Not enough signals (try retake)</span>
                    ) : null}
                  </div>
                  {whySentence ? (
                    <p className="hint" style={{ margin: "8px 0 0" }}>
                      {whySentence}
                    </p>
                  ) : null}
                  {r?.whySummary ? (
                    <p className="hint" style={{ margin: "8px 0 0" }}>
                      {r.whySummary}
                    </p>
                  ) : null}
                  <p className="subtle" style={{ margin: "8px 0 0" }}>
                    {sb.directChoice
                      ? "Signals: direct career choice (Phase 1–3 scoring skipped)."
                      : `Phase scores: Phase 1 ${p1}% • Phase 2 ${p2Label} • Phase 3 ${p3Label}`}
                  </p>
                  {(r?.strengthTraits?.length || r?.weakAreas?.length) ? (
                    <div style={{ marginTop: 8 }}>
                      {r?.strengthTraits?.length ? (
                        <p className="hint" style={{ margin: "0 0 4px" }}>
                          Strength traits: <b>{r.strengthTraits.join(", ")}</b>
                        </p>
                      ) : null}
                      {r?.weakAreas?.length ? (
                        <p className="hint" style={{ margin: 0 }}>
                          Weak areas: <b>{r.weakAreas.join(", ")}</b>
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  {!careerId ? (
                    <p className="hint" style={{ margin: "8px 0 0" }}>
                      Career mapping unavailable. Please retake test to refresh recommendations.
                    </p>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="stepActions" style={{ marginTop: 18 }}>
        <button className="btn ghost" type="button" onClick={onRetake} disabled={generating}>
          Retake Test
        </button>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn ghost" type="button" onClick={onCreateOwnTasks} disabled={generating}>
            Create my own tasks
          </button>
          <button className="btn primary" type="button" onClick={onGenerateTasks} disabled={generating || !selectedCareerId}>
            {generating ? "Generating..." : "Generate system tasks"}
          </button>
        </div>
      </div>
    </div>
  );
}

