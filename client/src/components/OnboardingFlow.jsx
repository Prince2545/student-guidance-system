import { useMemo, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";

const INTERESTS = ["coding", "design", "business", "science", "writing", "content", "data", "finance"];
const GOALS = ["college", "job", "entrepreneurship", "explore"];

export default function OnboardingFlow() {
  const setProfile = useGuidanceStore((s) => s.setProfile);
  const completeOnboarding = useGuidanceStore((s) => s.completeOnboarding);
  const authUser = useGuidanceStore((s) => s.authUser);
  const loading = useGuidanceStore((s) => s.loading);
  const error = useGuidanceStore((s) => s.error);

  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState({
    id: authUser?.id || `user_${Date.now().toString(16)}`,
    grade: 11,
    interests: ["coding"],
    goal: "explore",
    availableTimePerDay: 90,
    preferredDays: 6
  });

  const canNext = useMemo(() => {
    if (step === 3) return draft.interests.length > 0;
    if (step === 5) return draft.availableTimePerDay >= 15;
    return true;
  }, [step, draft]);

  function toggleInterest(interest) {
    const next = new Set(draft.interests);
    if (next.has(interest)) next.delete(interest);
    else if (next.size < 4) next.add(interest);
    setDraft((p) => ({ ...p, interests: [...next] }));
  }

  async function finish() {
    setProfile({
      ...draft,
      behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 }
    });
    await completeOnboarding();
  }

  return (
    <section className="startup stage-enter">
      <div className="onboardingCard">
        <div className="progressHeader">
          <p className="eyebrow">Guided setup</p>
          <p className="subtle">Step {step}/6</p>
        </div>
        <div className="stepBar">
          <div style={{ width: `${(step / 6) * 100}%` }} />
        </div>

        {step === 1 && (
          <div className="stepPanel">
            <h2>Welcome</h2>
            <p className="subtle">Set your profile once and get a personalized study and career guidance dashboard.</p>
          </div>
        )}

        {step === 2 && (
          <div className="stepPanel">
            <h2>Select your class</h2>
            <div className="pillRow">
              {[10, 11, 12].map((g) => (
                <button key={g} className={draft.grade === g ? "pill active" : "pill"} onClick={() => setDraft((p) => ({ ...p, grade: g }))}>
                  Class {g}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stepPanel">
            <h2>Select interests</h2>
            <p className="subtle">Pick up to 4 interests.</p>
            <div className="pillRow wrap">
              {INTERESTS.map((interest) => (
                <button
                  key={interest}
                  className={draft.interests.includes(interest) ? "pill active" : "pill"}
                  onClick={() => toggleInterest(interest)}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="stepPanel">
            <h2>Select your goal</h2>
            <div className="pillRow wrap">
              {GOALS.map((goal) => (
                <button key={goal} className={draft.goal === goal ? "pill active" : "pill"} onClick={() => setDraft((p) => ({ ...p, goal }))}>
                  {goal}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="stepPanel">
            <h2>Available time per day</h2>
            <input
              type="range"
              min={15}
              max={240}
              step={15}
              value={draft.availableTimePerDay}
              onChange={(e) => setDraft((p) => ({ ...p, availableTimePerDay: Number(e.target.value) }))}
            />
            <p className="subtle">{draft.availableTimePerDay} minutes / day</p>
          </div>
        )}

        {step === 6 && (
          <div className="stepPanel">
            <h2>Confirm setup</h2>
            <div className="confirmGrid">
              <div><span>Class</span><b>{draft.grade}</b></div>
              <div><span>Goal</span><b>{draft.goal}</b></div>
              <div><span>Interests</span><b>{draft.interests.join(", ")}</b></div>
              <div><span>Time/day</span><b>{draft.availableTimePerDay} min</b></div>
            </div>
          </div>
        )}

        {error && <div className="error">{error}</div>}

        <div className="stepActions">
          <button className="btn ghost" disabled={step === 1 || loading} onClick={() => setStep((s) => Math.max(1, s - 1))}>
            Back
          </button>
          {step < 6 ? (
            <button className="btn primary" disabled={!canNext || loading} onClick={() => setStep((s) => Math.min(6, s + 1))}>
              Continue
            </button>
          ) : (
            <button className="btn primary" disabled={loading} onClick={finish}>
              {loading ? "Generating plan..." : "Finish & Generate Plan"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
