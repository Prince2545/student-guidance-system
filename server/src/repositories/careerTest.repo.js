import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "career_tests.json";

function buildUserRecordId(userId) {
  return `career_test_${userId}`;
}

export function getLatestCareerTestByUserId(userId) {
  return readCollection(FILE).find((t) => t.userId === userId) || null;
}

export function upsertCareerTest({ userId, testRun }) {
  const tests = readCollection(FILE);
  const id = buildUserRecordId(userId);
  const now = new Date().toISOString();

  const next = {
    id,
    userId,
    updatedAt: now,
    createdAt: undefined,
    testRun,
  };

  const existingIdx = tests.findIndex((t) => t.id === id);
  if (existingIdx >= 0) {
    next.createdAt = tests[existingIdx].createdAt;
    tests[existingIdx] = { ...tests[existingIdx], ...next };
  } else {
    next.createdAt = now;
    tests.push(next);
  }

  writeCollection(FILE, tests);
  return next;
}

