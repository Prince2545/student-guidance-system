import { makeId } from "../util/ids.js";
import { deleteProject, getProjectById, listProjectsByUser, upsertProject } from "../repositories/project-work.repo.js";

export function listProjects(req, res) {
  const items = listProjectsByUser(req.auth.sub);
  res.json({ data: items, meta: { ts: new Date().toISOString(), version: "v1" } });
}

export function createProject(req, res) {
  const now = new Date().toISOString();
  const project = {
    id: makeId("proj"),
    ownerId: req.auth.sub,
    title: req.body?.title || "Untitled Project",
    description: req.body?.description || "",
    status: "active",
    createdAt: now,
    updatedAt: now
  };
  upsertProject(project);
  res.json({ data: project, meta: { ts: now, version: "v1" } });
}

export function updateProject(req, res, next) {
  try {
    const project = getProjectById(req.params.projectId);
    if (!project || project.ownerId !== req.auth.sub) {
      const e = new Error("Project not found");
      e.status = 404;
      throw e;
    }
    const nextProject = { ...project, ...req.body, updatedAt: new Date().toISOString() };
    upsertProject(nextProject);
    res.json({ data: nextProject, meta: { ts: new Date().toISOString(), version: "v1" } });
  } catch (err) {
    next(err);
  }
}

export function removeProject(req, res) {
  deleteProject(req.params.projectId);
  res.json({ data: { ok: true }, meta: { ts: new Date().toISOString(), version: "v1" } });
}
