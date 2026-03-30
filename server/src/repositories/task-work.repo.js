import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "tasks_work.json";

export function listTasksByProject(projectId) {
  return readCollection(FILE).filter((t) => t.projectId === projectId);
}

export function listTasksByOwner(ownerId) {
  return readCollection(FILE).filter((t) => t.ownerId === ownerId);
}

export function getTaskById(id) {
  return readCollection(FILE).find((t) => t.id === id) || null;
}

export function upsertTask(task) {
  const all = readCollection(FILE);
  upsertById(all, task);
  writeCollection(FILE, all);
  return task;
}

export function deleteTask(id) {
  const all = readCollection(FILE);
  writeCollection(FILE, all.filter((t) => t.id !== id));
}
