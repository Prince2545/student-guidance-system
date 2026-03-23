import { useEffect, useState } from "react";
import TodayPlan from "./components/TodayPlan.jsx";
import WeeklyPlan from "./components/WeeklyPlan.jsx";
import Roadmap from "./components/Roadmap.jsx";
import ProgressAnalytics from "./components/ProgressAnalytics.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import OnboardingFlow from "./components/OnboardingFlow.jsx";
import { useGuidanceStore } from "./store/useGuidanceStore.js";

export default function App() {
  const appReady = useGuidanceStore((s) => s.appReady);
  const setAppReady = useGuidanceStore((s) => s.setAppReady);
  const onboardingComplete = useGuidanceStore((s) => s.onboardingComplete);
  const loading = useGuidanceStore((s) => s.loading);
  const resetExperience = useGuidanceStore((s) => s.resetExperience);
  const [tab, setTab] = useState("today");

  useEffect(() => {
    const t = setTimeout(() => setAppReady(true), 1800);
    return () => clearTimeout(t);
  }, [setAppReady]);

  if (!appReady) return <LoadingScreen />;
  if (!onboardingComplete) return <OnboardingFlow />;

  return (
    <div className="wrap stage-enter">
      <header className="header">
        <div>
          <h1>Student Guidance System</h1>
          <div className="sub">AI-guided student planning engine</div>
        </div>
        <div className="headerActions">
          {loading && <span className="pulseDot">Syncing...</span>}
          <button className="btn ghost resetBtn" onClick={resetExperience}>Reset</button>
        </div>
      </header>
      <div className="grid">
        <main className="card dashboardCard">
          <nav className="tabs">
            <button className={tab === "today" ? "tab active" : "tab"} onClick={() => setTab("today")}>Today Plan</button>
            <button className={tab === "week" ? "tab active" : "tab"} onClick={() => setTab("week")}>Weekly Plan</button>
            <button className={tab === "roadmap" ? "tab active" : "tab"} onClick={() => setTab("roadmap")}>Roadmap</button>
            <button className={tab === "progress" ? "tab active" : "tab"} onClick={() => setTab("progress")}>Progress</button>
          </nav>
          <section className="tabBody">
            {tab === "today" && <TodayPlan />}
            {tab === "week" && <WeeklyPlan />}
            {tab === "roadmap" && <Roadmap />}
            {tab === "progress" && <ProgressAnalytics />}
          </section>
        </main>
      </div>
    </div>
  );
}
