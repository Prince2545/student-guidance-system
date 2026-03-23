import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "progress.json";

export function getProgressByUserId(userId) {
  return readCollection(FILE).find((p) => p.userId === userId) || null;
}

export function upsertProgress(progress) {
  const all = readCollection(FILE);
  upsertById(all, progress);
  writeCollection(FILE, all);
  return progress;
}
