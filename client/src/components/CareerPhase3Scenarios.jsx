export const PHASE3_SCENARIO_POOL = [
  {
    id: "sc_problem",
    prompt: "Scenario: You are given a difficult problem with no clear solution. What do you do?",
    traitsHint: { analysis: 2, structure: 2, experiments: 1 }
  },
  {
    id: "sc_learning",
    prompt: "Scenario: You start learning something new. Best approach?",
    traitsHint: { structure: 2, analysis: 2, people: 1 }
  },
  {
    id: "sc_uncertainty",
    prompt: "Scenario: You must make a decision with incomplete info. How do you proceed?",
    traitsHint: { analysis: 2, leadership: 1, structure: 1 }
  },
  {
    id: "sc_collision",
    prompt: "Scenario: Two ideas are competing and both seem promising. What do you do?",
    traitsHint: { experiments: 2, creativity: 2, analysis: 1 }
  },
  {
    id: "sc_collab",
    prompt: "Scenario: You’re stuck and progress is slow. How do you ask for help or collaborate?",
    traitsHint: { people: 2, leadership: 1, service: 1 }
  }
];

function countWords(text) {
  const t = String(text || "").trim();
  if (!t) return 0;
  return t.split(/\s+/).filter(Boolean).length;
}

export default function CareerPhase3Scenarios({ scenario, value, onChange, minWords = 80, maxWords = 500, validation = null }) {
  const text = value || "";
  const localWords = countWords(text);
  const words = Number(validation?.wordCount ?? localWords);
  const tooShort = Boolean(validation?.tooShort ?? words < minWords);
  const canContinue = validation ? Boolean(validation?.isValid) : !tooShort && words > 0;
  const message = validation?.message || (tooShort ? `Need at least ${minWords} words.` : "Looks good. You can continue.");

  return (
    <div className="stepPanel">
      <h2>Scenario-based writing</h2>
      <p className="subtle">Type your answer. Minimum words required.</p>

      <section style={{ marginTop: 16 }}>
        <div className="hint" style={{ marginBottom: 8 }}>
          <b>{scenario?.prompt}</b>
        </div>
        <label className="hint" style={{ display: "block", marginBottom: 8 }}>
          Your answer ({words} words)
        </label>
        <textarea
          className="textArea"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Explain your approach, what you would do first, and why..."
          rows={10}
        />
        <p className="subtle" style={{ marginTop: 8 }}>
          {message}
        </p>
        {/* Keep UX simple: parent decides the Continue button. */}
        <div style={{ display: "none" }}>{canContinue ? "ok" : "not-ok"}</div>
      </section>
    </div>
  );
}

