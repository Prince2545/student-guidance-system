import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "portfolio.json";

function buildPortfolioId(userId, taskId) {
  return `portfolio_${userId}_${taskId}`;
}

export function listPortfolioByUserId(userId) {
  return readCollection(FILE).filter((p) => p.userId === userId);
}

export function upsertPortfolioArtifact({ userId, task }) {
  const all = readCollection(FILE);
  const now = new Date().toISOString();

  const portfolioArtifactId = buildPortfolioId(userId, task?.id);
  const next = {
    id: portfolioArtifactId,
    userId,
    taskId: task?.id,
    taskTitle: task?.title || "",
    careerId: task?.careerId || null,
    subjectStream: task?.subjectStream || null,
    portfolioArtifact: Boolean(task?.portfolioArtifact),
    createdAt: now,
    updatedAt: now,
    meta: {
      scope: task?.scope || null,
      source: task?.source || "career",
    },
  };

  upsertById(all, next);
  writeCollection(FILE, all);
  return next;
}

