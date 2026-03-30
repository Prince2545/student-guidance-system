import { useMemo, useRef, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";
import TaskDrawer from "./TaskDrawer.jsx";

function isTaskDone(t) {
  return t.status === "completed" || Boolean(t.completedDate);
}

export default function TasksWorkspace() {
  const tasks = useGuidanceStore((s) => s.tasks);
  const progress = useGuidanceStore((s) => s.progress);
  const plan = useGuidanceStore((s) => s.plan);
  const authUser = useGuidanceStore((s) => s.authUser);
  const selectedCareerId = useGuidanceStore((s) => s.selectedCareerId);
  const createTask = useGuidanceStore((s) => s.createTask);
  const selectTask = useGuidanceStore((s) => s.selectTask);
  const toggleTask = useGuidanceStore((s) => s.toggleTask);
  const [showCreate, setShowCreate] = useState(false);
  const [completeBusy, setCompleteBusy] = useState(false);
  const completeGuardRef = useRef(false);
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    category: "general",
    priority: "medium",
    estimatedTime: 30,
    notes: ""
  });

  const careerTasks = useMemo(() => {
    if (!selectedCareerId) return tasks;
    return tasks.filter((t) => t.careerId === selectedCareerId);
  }, [tasks, selectedCareerId]);

  const activeTasks = useMemo(() => {
    return careerTasks
      .filter((t) => t.isUnlocked && !isTaskDone(t))
      .sort((a, b) => Number(a.sequenceIndex ?? 0) - Number(b.sequenceIndex ?? 0));
  }, [careerTasks]);

  const completedTasks = useMemo(() => {
    return careerTasks
      .filter((t) => isTaskDone(t))
      .sort((a, b) => Number(b.sequenceIndex ?? 0) - Number(a.sequenceIndex ?? 0));
  }, [careerTasks]);

  const todayMission = activeTasks[0] || null;
  const totalMissions = Number(plan?.meta?.sequence?.count || 21);
  const streak = progress?.behaviorMetrics?.streak || 0;

  const [completedOpen, setCompletedOpen] = useState(true);

  function isSameLocalDay(iso) {
    if (!iso) return false;
    const d = new Date(iso);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  }

  function dayBadgeForSequence(seq, currentSeq) {
    if (seq === currentSeq) return "Just now";
    if (seq === currentSeq + 1) return "Yesterday";
    return "Soon";
  }

  function submitCreate(e) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    createTask({ ...draft, status: "pending", attachments: [] });
    setDraft({
      title: "",
      description: "",
      category: "general",
      priority: "medium",
      estimatedTime: 30,
      notes: ""
    });
    setShowCreate(false);
  }

  return (
    <div className="workspace">
      {/* Reference UI includes a welcome banner; keep task-creation logic but hide entry button. */}
      <div className="welcomeBanner">
        <div className="welcomeText">
          <div className="welcomeTitle">
            Welcome back, {authUser?.name || "Student"}!
          </div>
          <div className="welcomeSubtitle">Ready to crush your goals?</div>
        </div>
        <div className="welcomeStreak">
          Streak <b>{streak}</b> day{streak === 1 ? "" : "s"}
        </div>
      </div>

      {showCreate && (
        <form className="createCard" onSubmit={submitCreate}>
          <div className="twoCol">
            <div>
              <label>Title</label>
              <input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            </div>
            <div>
              <label>Estimated Time (min)</label>
              <input
                type="number"
                min={5}
                value={draft.estimatedTime}
                onChange={(e) => setDraft((d) => ({ ...d, estimatedTime: Number(e.target.value || 0) }))}
              />
            </div>
          </div>
          <label>Description</label>
          <textarea className="textArea" value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} />
          <div className="twoCol">
            <div>
              <label>Category</label>
              <select value={draft.category} onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}>
                <option value="general">general</option>
                <option value="academic">academic</option>
                <option value="skill">skill</option>
                <option value="career">career</option>
                <option value="habits">habits</option>
              </select>
            </div>
            <div>
              <label>Priority</label>
              <select value={draft.priority} onChange={(e) => setDraft((d) => ({ ...d, priority: e.target.value }))}>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
              </select>
            </div>
          </div>
          <div className="toolbarActions">
            <button className="btn ghost" type="button" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn primary" type="submit">Create Task</button>
          </div>
        </form>
      )}

      {todayMission ? (
        <div style={{ marginTop: 14 }}>
          <div className="missionHeadingRow">
            <div className="missionHeading">Today&apos;s Mission</div>
            <div className="missionQuestionIndicator">
              Mission {Number(todayMission.sequenceIndex ?? 0) + 1} of {totalMissions}
            </div>
          </div>

          <article className="taskCard missionHero missionHeroCard">
            <div className="missionHeroGrid">
              <div className="missionHeroContent">
                <div className="missionTitleRow">
                  <h4 className="missionTitle">{todayMission.title}</h4>
                  <span className="badge" style={{ borderColor: "rgba(110,168,254,.55)", background: "rgba(110,168,254,.10)" }}>
                    Mission unlocked
                  </span>
                </div>

                <p className="hint clamp2 missionDesc" style={{ marginTop: 2 }}>
                  {todayMission.description || "No description yet. Open details to see the steps."}
                </p>

                <div className="missionMetaRow">
                  <span className="metaIcon">◎</span>
                  <span className="metaText">{todayMission.subjectStream || todayMission.category || "Skill"}</span>
                  <span className="metaSep" />
                  <span className="metaIcon">⬚</span>
                  <span className="metaText">
                    {todayMission.difficultyTier || todayMission.difficulty ? `Tier ${todayMission.difficultyTier || todayMission.difficulty}` : "Difficulty"}
                  </span>
                  <span className="metaSep" />
                  <span className="metaIcon">⏱</span>
                  <span className="metaText">{todayMission.estimatedTime} min</span>
                </div>

                <div className="missionMiniStepsCard">
                  <div className="missionMiniStepsTitle">Mini Steps</div>
                  <div className="missionMiniStepsValue">
                    {Array.isArray(todayMission.steps) ? todayMission.steps.length : 0}
                    {Array.isArray(todayMission.steps) && todayMission.steps.length === 1 ? " step" : " steps"}
                  </div>
                </div>

                {(() => {
                  const currentSeq = Number(todayMission.sequenceIndex ?? 0);
                  const pendingQueue = careerTasks
                    .filter((t) => !isTaskDone(t))
                    .slice()
                    .sort((a, b) => Number(a.sequenceIndex ?? 0) - Number(b.sequenceIndex ?? 0));
                  const portfolioTask = pendingQueue.find((t) => t.portfolioArtifact === true && Number(t.sequenceIndex ?? 0) > currentSeq) || null;
                  const explorerTask = pendingQueue.find((t) => (t.portfolioArtifact !== true) && Number(t.sequenceIndex ?? 0) > currentSeq) || null;
                  return (
                    <div className="missionPreviewStack">
                      {portfolioTask ? (
                        <div className="missionPreviewRow">
                          <div className="missionPreviewLeft">
                            <div className="previewCheck">✓</div>
                            <div className="previewMainText">
                              Portfolio Project
                              <div className="previewSubText">{portfolioTask.title}</div>
                            </div>
                          </div>
                          <div className="previewRightBadge">{dayBadgeForSequence(Number(portfolioTask.sequenceIndex ?? 0), currentSeq)}</div>
                        </div>
                      ) : null}

                      {explorerTask ? (
                        <div className="missionPreviewRow">
                          <div className="missionPreviewLeft">
                            <div className="previewCheck">✓</div>
                            <div className="previewMainText">
                              Daily Explorer
                              <div className="previewSubText">{explorerTask.title}</div>
                            </div>
                          </div>
                          <div className="previewRightBadge">{dayBadgeForSequence(Number(explorerTask.sequenceIndex ?? 0), currentSeq)}</div>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}

                <div className="missionCtaRow">
                  <button className="btn ghost" type="button" onClick={() => selectTask(todayMission.id)}>
                    Details
                  </button>
                  <button
                    className="btn primary"
                    type="button"
                    disabled={completeBusy || isTaskDone(todayMission)}
                    onClick={async () => {
                      if (completeBusy || completeGuardRef.current) return;
                      if (!window.confirm("Complete this task now?")) return;
                      completeGuardRef.current = true;
                      setCompleteBusy(true);
                      try {
                        // Ensure idempotency + avoid double completion.
                        await toggleTask(todayMission.id, true);
                      } finally {
                        setCompleteBusy(false);
                        completeGuardRef.current = false;
                      }
                    }}
                  >
                    Complete
                  </button>
                </div>
                <p className="hint" style={{ marginTop: 8 }}>
                  NOTE: Upload your work before submitting. (PDF, image, video, etc.)
                </p>
              </div>

              <div className="missionIllustrationWrap" aria-hidden="true">
                <img className="missionIllustration" src="/exact-assets/mission_illustration.png" alt="" />
              </div>
            </div>

            <div className="missionViewAllRow">
              <button
                className="btn ghost missionViewAll"
                type="button"
                onClick={() => {
                  const el = document.querySelector(".completedSection");
                  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                View All
              </button>
            </div>
          </article>
        </div>
      ) : (
        <div className="emptyCard" style={{ marginTop: 14 }}>
          <h3>Waiting for the next mission</h3>
          <p className="hint">Complete your current mission to unlock what&apos;s next.</p>
        </div>
      )}

      <section className="completedSection">
        <div className="folderHeader">
          <div className="boxTitle" style={{ marginBottom: 0 }}>Completed Tasks</div>
          <button className="btn ghost" type="button" onClick={() => setCompletedOpen((v) => !v)}>
            {completedOpen ? "Collapse" : "Expand"}
          </button>
        </div>

        {!completedOpen ? null : completedTasks.length === 0 ? (
          <p className="hint">Nothing completed yet. Your first mission will appear here.</p>
        ) : (
          <div className="taskGrid" style={{ marginTop: 12 }}>
            {completedTasks.map((task) => {
              const completedToday = isSameLocalDay(task.updatedAt);
              const ts = task.updatedAt ? new Date(task.updatedAt).toLocaleDateString() : "";
              return (
                <article key={task.id} className="taskCard done">
                  <div className="taskHead">
                    <h4>{task.title}</h4>
                    <button className="miniBtn" onClick={() => selectTask(task.id)}>Details</button>
                  </div>
                  <p className="hint clamp2">{task.description || ""}</p>
                  <div className="meta">
                    <span className="badge">{task.subjectStream || task.category}</span>
                    <span className="badge">{task.estimatedTime} min</span>
                  </div>
                  <div className="completedMeta">
                    {completedToday ? "Completed today" : `Completed on ${ts}`}
                  </div>
                  <div className="taskFoot">
                    <button className="btn ghost" onClick={() => toggleTask(task.id, false)}>Mark Pending</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <TaskDrawer />
    </div>
  );
}
