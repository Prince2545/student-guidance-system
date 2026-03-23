import { readCollection, writeCollection, upsertById } from "./jsondb.js";

const FILE = "plans.json";

export function getPlanById(id) {
  return readCollection(FILE).find((p) => p.id === id) || null;
}

export function listPlansByUser(userId) {
  return readCollection(FILE).filter((p) => p.userId === userId);
}

export function upsertPlan(plan) {
  const plans = readCollection(FILE);
  upsertById(plans, plan);
  writeCollection(FILE, plans);
  return plan;
}
