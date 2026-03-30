import { useEffect, useMemo, useState } from "react";

const LINES = ["Discover your future", "Build real skills", "Start your journey"];

export default function WelcomeScreen({ onGetStarted }) {
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);

  useEffect(() => {
    const line = LINES[lineIdx] || "";
    if (charIdx < line.length) {
      const t = setTimeout(() => setCharIdx((c) => c + 1), 55);
      return () => clearTimeout(t);
    }
    const hold = setTimeout(() => {
      setLineIdx((i) => (i + 1) % LINES.length);
      setCharIdx(0);
    }, 900);
    return () => clearTimeout(hold);
  }, [lineIdx, charIdx]);

  const animatedText = useMemo(() => (LINES[lineIdx] || "").slice(0, charIdx), [lineIdx, charIdx]);

  return (
    <section className="startup stage-enter welcomeFullScreen">
      <div className="welcomeHeroCard">
        <p className="eyebrow">Student Growth Platform</p>
        <h2 className="welcomeTyping">
          {animatedText}
          <span className="typingCaret" aria-hidden="true">
            |
          </span>
        </h2>
        <p className="subtle">Get guidance, daily missions, and portfolio-ready outcomes in one place.</p>
        <button className="btn primary" type="button" onClick={onGetStarted}>
          Get Started
        </button>
      </div>
    </section>
  );
}

