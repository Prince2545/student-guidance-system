import { useMemo, useRef, useState } from "react";
import { useGuidanceStore } from "../store/useGuidanceStore.js";
import { getAttachmentBlob } from "../utils/localFilesDb.js";

const CATEGORIES = ["general", "academic", "skill", "career", "habits"];
const PRIORITIES = ["low", "medium", "high"];

export default function TaskDrawer() {
  const tasks = useGuidanceStore((s) => s.tasks);
  const selectedTaskId = useGuidanceStore((s) => s.selectedTaskId);
  const closeTask = useGuidanceStore((s) => s.closeTask);
  const updateTask = useGuidanceStore((s) => s.updateTask);
  const deleteTask = useGuidanceStore((s) => s.deleteTask);
  const addTaskAttachment = useGuidanceStore((s) => s.addTaskAttachment);
  const uploadTaskAttachment = useGuidanceStore((s) => s.uploadTaskAttachment);
  const removeTaskAttachment = useGuidanceStore((s) => s.removeTaskAttachment);

  const task = useMemo(() => tasks.find((t) => t.id === selectedTaskId) || null, [tasks, selectedTaskId]);
  const [linkValue, setLinkValue] = useState("");
  const fileInputRef = useRef(null);

  if (!task) return null;

  function onField(field, value) {
    updateTask(task.id, { [field]: value });
  }

  function onDelete() {
    if (!window.confirm("Delete this task?")) return;
    deleteTask(task.id);
  }

  function attachLink() {
    if (!linkValue.trim()) return;
    addTaskAttachment(task.id, { name: linkValue, url: linkValue, type: "link" });
    setLinkValue("");
  }

  function attachFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    uploadTaskAttachment(task.id, file).catch(() => {});
    event.target.value = "";
  }

  async function openAttachment(a) {
    if (a?.type !== "local-file" || !a?.localBlobKey) return;
    const rec = await getAttachmentBlob(a.localBlobKey);
    if (!rec?.blob) return;
    const objectUrl = URL.createObjectURL(rec.blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = a.name || "attachment";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }

  return (
    <aside className="drawerOverlay" onClick={closeTask}>
      <section className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawerHeader">
          <h3>Task Detail</h3>
          <button className="btn ghost" onClick={closeTask}>Close</button>
        </div>

        <label>Title</label>
        <input value={task.title} onChange={(e) => onField("title", e.target.value)} />

        <label>Description</label>
        <textarea className="textArea" value={task.description} onChange={(e) => onField("description", e.target.value)} />

        {task.why ? (
          <div className="boxCard" style={{ marginTop: 12 }}>
            <div className="boxTitle">Why this matters</div>
            <p className="hint" style={{ marginTop: 8, marginBottom: 0 }}>{task.why}</p>
          </div>
        ) : null}

        {task.expectedOutcome ? (
          <div className="boxCard" style={{ marginTop: 12 }}>
            <div className="boxTitle">Expected outcome</div>
            <p className="hint" style={{ marginTop: 8, marginBottom: 0 }}>{task.expectedOutcome}</p>
          </div>
        ) : null}

        {Array.isArray(task.steps) && task.steps.length > 0 ? (
          <div className="boxCard" style={{ marginTop: 12 }}>
            <div className="boxTitle">Steps</div>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {task.steps.map((s, i) => (
                <li key={`${task.id}_step_${i}`} style={{ marginBottom: 6, color: "var(--muted)", fontSize: 13, lineHeight: 1.45 }}>
                  <span style={{ color: "var(--good)", fontWeight: 900, marginRight: 8 }}>✓</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {Array.isArray(task.materialsRequired) && task.materialsRequired.length > 0 ? (
          <div className="boxCard" style={{ marginTop: 12 }}>
            <div className="boxTitle">Materials required</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {task.materialsRequired.map((m, i) => (
                <li key={`${task.id}_material_${i}`} style={{ marginBottom: 6, color: "var(--muted)", fontSize: 13 }}>
                  {m}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <section className="twoCol">
          <div>
            <label>Category</label>
            <select value={task.category} onChange={(e) => onField("category", e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label>Priority</label>
            <select value={task.priority} onChange={(e) => onField("priority", e.target.value)}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </section>

        <section className="twoCol">
          <div>
            <label>Status</label>
            <select value={task.status} onChange={(e) => onField("status", e.target.value)}>
              <option value="pending">pending</option>
              <option value="completed">completed</option>
            </select>
          </div>
          <div>
            <label>Estimated Time (min)</label>
            <input
              type="number"
              min={5}
              value={task.estimatedTime}
              onChange={(e) => onField("estimatedTime", Number(e.target.value || 0))}
            />
          </div>
        </section>

        <label>Notes</label>
        <textarea className="textArea" value={task.notes} onChange={(e) => onField("notes", e.target.value)} />

        <label>Attachments</label>
        <div className="attachmentActions">
          <input placeholder="https://resource-link" value={linkValue} onChange={(e) => setLinkValue(e.target.value)} />
          <button className="btn" onClick={attachLink}>Add Link</button>
          <input ref={fileInputRef} type="file" onChange={attachFile} style={{ display: "none" }} />
          <button
            className="btn ghost"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{ borderColor: "rgba(110,168,254,.35)", background: "rgba(110,168,254,.08)" }}
          >
            Upload file
          </button>
        </div>
        {(Array.isArray(task.attachments) ? task.attachments : []).length === 0 ? (
          <p className="hint">No attachments yet.</p>
        ) : (
          <ul className="cleanList">
            {(Array.isArray(task.attachments) ? task.attachments : []).map((a) => (
              <li key={a.id}>
                {a.type === "local-file" ? (
                  <button className="linkPill" type="button" onClick={() => openAttachment(a)}>
                    {a.name}
                  </button>
                ) : (
                  <a href={a.url} target="_blank" rel="noreferrer" className="linkPill">
                    {a.name}
                  </a>
                )}
                <button className="miniBtn" onClick={() => removeTaskAttachment(task.id, a.id)}>remove</button>
              </li>
            ))}
          </ul>
        )}

        <div className="drawerFooter">
          <span className="hint">Updated: {new Date(task.updatedAt).toLocaleString()}</span>
          <button className="btn danger" onClick={onDelete}>Delete Task</button>
        </div>
      </section>
    </aside>
  );
}
