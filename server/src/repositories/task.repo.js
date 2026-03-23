import { readCollection } from "./jsondb.js";

const FILE = "tasks.json";

export function listTasks() {
  return readCollection(FILE);
}

export function getTaskById(id) {
  return listTasks().find((t) => t.id === id) || null;
}
