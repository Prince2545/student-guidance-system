export const PHASE2_QUESTION_POOL = [
  {
    id: "q_free_time",
    prompt: "What do you enjoy doing in free time?",
    options: [
      { id: "people_service", label: "Helping people / caring", traits: { people: 3, service: 3, empathy: 2 } },
      { id: "machines_build", label: "Building / fixing things", traits: { machines: 3, analysis: 2, structure: 1 } },
      { id: "ideas_create", label: "Creating / writing ideas", traits: { ideas: 3, creativity: 3, analysis: 1 } },
      { id: "planning_business", label: "Planning / managing plans", traits: { leadership: 3, people: 1, analysis: 2 } },
    ]
  },
  {
    id: "q_work_style",
    prompt: "Do you prefer working with people, machines, or ideas?",
    options: [
      { id: "people", label: "People", traits: { people: 3 } },
      { id: "machines", label: "Machines / systems", traits: { machines: 3, structure: 2 } },
      { id: "ideas", label: "Ideas / creativity", traits: { ideas: 3, creativity: 3 } }
    ]
  },
  {
    id: "q_problem_create",
    prompt: "Do you like solving problems or creating things?",
    options: [
      { id: "solve", label: "Solve problems", traits: { analysis: 3, experiments: 1, structure: 2 } },
      { id: "create", label: "Create things", traits: { ideas: 2, creativity: 3, experiments: 1 } },
      { id: "both", label: "Both (learn and improve)", traits: { analysis: 2, ideas: 2, experiments: 2, structure: 1 } }
    ]
  },
  {
    id: "q_learning",
    prompt: "When you learn something new, what feels most natural?",
    options: [
      { id: "practice", label: "Practice first, refine later", traits: { experiments: 3, machines: 1, analysis: 1 } },
      { id: "study", label: "Study concepts before deep practice", traits: { structure: 3, analysis: 2 } },
      { id: "explain", label: "Explain it to someone / share it", traits: { people: 2, ideas: 2, creativity: 1 } }
    ]
  },
  {
    id: "q_quality",
    prompt: "What matters more to you in a project?",
    options: [
      { id: "accuracy", label: "Correctness and reliability", traits: { analysis: 3, structure: 3 } },
      { id: "impact", label: "Impact on real people or outcomes", traits: { people: 3, service: 2, leadership: 1 } },
      { id: "creativity", label: "Creativity and fresh ideas", traits: { ideas: 3, creativity: 3, experiments: 1 } }
    ]
  }
  ,
  {
    id: "q_collab",
    prompt: "When working on something big, what helps you most?",
    options: [
      { id: "team", label: "Team conversations and feedback", traits: { people: 3, leadership: 2, service: 1 } },
      { id: "solo", label: "Solo focus with clear milestones", traits: { structure: 3, analysis: 2 } },
      { id: "prototype", label: "Build a prototype and iterate", traits: { experiments: 3, creativity: 2 } }
    ]
  },
  {
    id: "q_risk",
    prompt: "Pick the approach you’re most drawn to:",
    options: [
      { id: "explore", label: "Explore lots of options quickly", traits: { experiments: 3, ideas: 2, creativity: 2 } },
      { id: "optimize", label: "Optimize what already works", traits: { analysis: 3, structure: 2 } },
      { id: "serve", label: "Focus on the people it affects", traits: { people: 2, service: 3, leadership: 1 } }
    ]
  },
  {
    id: "q_story",
    prompt: "How do you prefer to communicate your work?",
    options: [
      { id: "writing", label: "Writing (notes, reports, explanations)", traits: { ideas: 2, creativity: 2, analysis: 2 } },
      { id: "talk", label: "Talking and presenting to others", traits: { people: 2, leadership: 2, service: 1 } },
      { id: "making", label: "Making demos or tangible results", traits: { machines: 2, experiments: 2, structure: 1 } }
    ]
  }
];

function normalizeText(s) {
  return String(s || "").trim();
}

export function getSelectedOptionTraits({ question, selectedOptionId }) {
  if (!question || !selectedOptionId) return {};
  const opt = question.options.find((o) => o.id === selectedOptionId);
  return opt?.traits ? { ...opt.traits } : {};
}

export default function CareerPhase2Questions({ question, value, onChange }) {
  const selectedOptionId = value?.selectedOptionId || null;
  const freeText = value?.freeText || "";

  return (
    <div className="stepPanel">
      <h2>Deep interest questions</h2>
      <p className="subtle">Answer thoughtfully. You can add a short written note.</p>

      <section style={{ marginTop: 16 }}>
        <div className="hint" style={{ marginBottom: 8 }}>
          <b>{question?.prompt}</b>
        </div>
        <div className="pillRow wrap">
          {(question?.options || []).map((opt) => {
            const active = selectedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={active ? "pill active" : "pill"}
                onClick={() => {
                  const nextSelectedId = active ? null : opt.id;
                  // Mutual exclusivity:
                  // - If selecting an option, clear custom text.
                  // - If unselecting, keep existing custom text.
                  const nextFreeText = nextSelectedId ? "" : freeText;
                  onChange({ ...(value || {}), selectedOptionId: nextSelectedId, freeText: nextFreeText });
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <section style={{ marginTop: 18 }}>
        <label>Write your own answer (optional)</label>
        <textarea
          className="textArea"
          value={freeText}
          onChange={(e) => {
            // Mutual exclusivity: typing custom text clears MCQ selection.
            onChange({ ...(value || {}), selectedOptionId: null, freeText: e.target.value });
          }}
          placeholder="A short note about why you chose this..."
          rows={4}
        />
        <p className="subtle" style={{ marginTop: 8 }}>
          Stored for analysis: {normalizeText(freeText).length ? `${normalizeText(freeText).length} chars` : "none yet"}
        </p>
      </section>
    </div>
  );
}

