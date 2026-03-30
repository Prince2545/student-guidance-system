import { useMemo, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { getAttachmentBlob } from "../utils/localFilesDb.js";

export default function MyWork() {
  const tasks = useGuidanceStore((s) => s.tasks);
  const selectedCareerId = useGuidanceStore((s) => s.selectedCareerId);
  const completed = tasks.filter((t) => t.status === "completed");
  const [exporting, setExporting] = useState(false);
  const [tab, setTab] = useState("completed"); // completed | uploaded

  const groups = useMemo(() => {
    const filteredCompletedForGroups = selectedCareerId ? completed.filter((t) => t.careerId === selectedCareerId) : completed;
    const map = new Map();
    for (const t of filteredCompletedForGroups) {
      const careerId = t.careerId || "manual";
      const stream = t.subjectStream || "General";
      const key = `${careerId}__${stream}`;
      const label = careerId === "manual" ? `My Projects` : `${careerId} • ${stream}`;
      if (!map.has(key)) {
        map.set(key, { key, label, tasks: [] });
      }
      map.get(key).tasks.push(t);
    }
    const out = Array.from(map.values());
    out.sort((a, b) => b.tasks.length - a.tasks.length);
    return out;
  }, [completed, selectedCareerId]);

  const filteredTasks = selectedCareerId ? tasks.filter((t) => t.careerId === selectedCareerId) : tasks;
  const filteredCompleted = selectedCareerId ? completed.filter((t) => t.careerId === selectedCareerId) : completed;

  const totalCompleted = filteredCompleted.length;
  const portfolioItems = filteredCompleted.filter((t) => t.portfolioArtifact).length;
  const portfolioTasks = filteredTasks.filter((t) => t.portfolioArtifact);
  const canExportPortfolio = portfolioTasks.length > 0 && portfolioTasks.every((t) => t.status === "completed");

  const uploadedAttachmentExts = new Set([
    "pdf",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
    "mp4",
    "webm",
    "mov",
    "mkv",
    "avi",
    "m4v"
  ]);

  function isAllowedLocalUploadedFile(att) {
    if (!att || att.type !== "local-file") return false;
    const name = String(att.name || "").toLowerCase();
    const dot = name.lastIndexOf(".");
    if (dot === -1) return false;
    const ext = name.slice(dot + 1);
    return uploadedAttachmentExts.has(ext);
  }

  const uploadedTasks = useMemo(() => {
    return filteredCompleted
      .map((t) => ({
        task: t,
        attachments: Array.isArray(t.attachments) ? t.attachments.filter((a) => isAllowedLocalUploadedFile(a)) : []
      }))
      .filter((x) => x.attachments.length > 0);
  }, [filteredCompleted]);

  async function downloadLocalAttachment(att) {
    if (att?.type !== "local-file" || !att?.localBlobKey) return;
    const rec = await getAttachmentBlob(att.localBlobKey);
    if (!rec?.blob) return;
    const objectUrl = URL.createObjectURL(rec.blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = att?.name || "attachment";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }

  async function exportPortfolioZip() {
    setExporting(true);
    try {
      const zip = new JSZip();
      const summary = filteredCompleted.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        why: t.why || "",
        materialsRequired: t.materialsRequired || [],
        steps: t.steps || [],
        expectedOutcome: t.expectedOutcome || "",
        notes: t.notes || "",
        completedAt: t.completedAt || t.updatedAt || null,
        attachments: (t.attachments || []).map((a) => ({ name: a.name, type: a.type }))
      }));
      zip.file("portfolio-summary.json", JSON.stringify(summary, null, 2));

      for (const task of filteredCompleted) {
        const taskFolder = zip.folder(`task-${task.id}`);
        if (!taskFolder) continue;
        taskFolder.file(
          "details.txt",
          `Title: ${task.title}\nDescription: ${task.description || ""}\nWhy: ${task.why || ""}\nExpected Outcome: ${
            task.expectedOutcome || ""
          }\nMaterials: ${(task.materialsRequired || []).join(", ")}\nNotes: ${task.notes || ""}`
        );
        for (const att of task.attachments || []) {
          if (att.type === "local-file" && att.localBlobKey) {
            // eslint-disable-next-line no-await-in-loop
            const rec = await getAttachmentBlob(att.localBlobKey);
            if (rec?.blob) taskFolder.file(att.name || `${att.id}.bin`, rec.blob);
          }
        }
      }

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `student-portfolio-${new Date().toISOString().slice(0, 10)}.zip`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="workspace">
      <div className="toolbar">
        <h2>My Work</h2>
        <div className="toolbarActions">
          <div className="subtle" style={{ marginRight: 12 }}>
            Completed: <b>{totalCompleted}</b> • Portfolio-ready: <b>{portfolioItems}</b>
          </div>
          {canExportPortfolio ? (
            <button className="btn primary" type="button" onClick={exportPortfolioZip} disabled={exporting}>
              {exporting ? "Generating portfolio..." : "Generate downloadable portfolio"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="tabs" style={{ marginTop: 12, marginBottom: 6 }}>
        <button className={`tab ${tab === "completed" ? "active" : ""}`} type="button" onClick={() => setTab("completed")}>
          Completed Tasks
        </button>
        <button className={`tab ${tab === "uploaded" ? "active" : ""}`} type="button" onClick={() => setTab("uploaded")}>
          Uploaded Files
        </button>
      </div>

      {tab === "completed" && groups.length === 0 ? (
        <div className="emptyCard" style={{ marginTop: 18 }}>
          <h3>No completed work yet</h3>
          <p className="hint">Complete a mission and your output will show up here.</p>
        </div>
      ) : tab === "completed" ? (
        groups.map((g) => (
          <section key={g.key} className="boxCard" style={{ marginTop: 14 }}>
            <div className="folderHeader">
              <div>
                <div className="boxTitle" style={{ marginBottom: 0 }}>{g.label}</div>
                <div className="folderCount">{g.tasks.length} item{g.tasks.length === 1 ? "" : "s"}</div>
              </div>
              {g.tasks.some((t) => t.portfolioArtifact) ? (
                <span className="badge" style={{ borderColor: "rgba(45,212,191,.55)", background: "rgba(45,212,191,.08)" }}>
                  Portfolio-ready
                </span>
              ) : null}
            </div>
            <div className="taskGrid" style={{ marginTop: 12 }}>
              {g.tasks
                .slice()
                .sort((a, b) => Number(b.sequenceIndex ?? 0) - Number(a.sequenceIndex ?? 0))
                .map((t) => (
                  <article key={t.id} className="taskCard done">
                    <div className="taskHead">
                      <h4 style={{ margin: 0 }}>{t.title}</h4>
                      {t.portfolioArtifact ? (
                        <span className="badge" style={{ borderColor: "rgba(45,212,191,.65)" }}>
                          Portfolio
                        </span>
                      ) : null}
                    </div>
                    <p className="hint clamp2" style={{ marginTop: 8 }}>
                      {t.description || ""}
                    </p>

                    {t.notes ? (
                      <p className="subtle" style={{ margin: "10px 0 0" }}>
                        Notes: <b>{t.notes.slice(0, 120)}{t.notes.length > 120 ? "…" : ""}</b>
                      </p>
                    ) : null}

                    {Array.isArray(t.attachments) && t.attachments.length ? (
                      <div style={{ marginTop: 10 }}>
                        <div className="subtle" style={{ marginBottom: 6 }}>
                          Attachments
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {t.attachments.map((a) => (
                            <div key={a.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              {a?.type === "local-file" ? (
                                <button className="linkPill" type="button" onClick={() => downloadLocalAttachment(a)}>
                                  {a.name || "Attachment"}
                                </button>
                              ) : (
                                <a href={a.url} target="_blank" rel="noreferrer" className="linkPill">
                                  {a.name || "Attachment"}
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="hint" style={{ marginTop: 10 }}>
                        No attachments yet.
                      </p>
                    )}
                  </article>
                ))}
            </div>
          </section>
        ))
      ) : (
        <div style={{ marginTop: 10 }}>
          {uploadedTasks.length === 0 ? (
            <div className="emptyCard">
              <h3>No files uploaded yet</h3>
              <p className="hint">Complete a mission and attach your work to see it here.</p>
            </div>
          ) : (
            uploadedTasks.map(({ task: t, attachments }) => (
              <section key={`uploaded_${t.id}`} className="boxCard" style={{ marginTop: 14 }}>
                  <div className="folderHeader">
                    <div>
                      <div className="boxTitle" style={{ marginBottom: 0 }}>{t.title}</div>
                      <div className="folderCount">{attachments.length} file{attachments.length === 1 ? "" : "s"}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                    {attachments.map((a) => (
                      <div key={a.id} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <button className="linkPill" type="button" onClick={() => downloadLocalAttachment(a)}>
                          {a.name || "Attachment"}
                        </button>
                      </div>
                    ))}
                  </div>
              </section>
            ))
          )}
        </div>
      )}
    </div>
  );
}

