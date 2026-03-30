import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "projects_work.json";

export function listProjectsByUser(userId) {
  return readCollection(FILE).filter((p) => p.ownerId === userId);
}

export function getProjectById(id) {
  return readCollection(FILE).find((p) => p.id === id) || null;
}

export function upsertProject(project) {
  const all = readCollection(FILE);
  upsertById(all, project);
  writeCollection(FILE, all);
  return project;
}

export function deleteProject(id) {
  const all = readCollection(FILE);
  writeCollection(FILE, all.filter((p) => p.id !== id));
}
