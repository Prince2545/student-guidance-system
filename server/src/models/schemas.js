export const Goals = ["college", "job", "entrepreneurship", "explore"];

export function badRequest(message) {
  const e = new Error(message);
  e.status = 400;
  return e;
}

export function assertUserProfile(input) {
  if (!input) throw badRequest("UserProfile required");
  const { id, grade, interests, goal, availableTimePerDay, preferredDays, behaviorMetrics } = input;
  if (typeof id !== "string" || !id.trim()) throw badRequest("UserProfile.id must be string");
  if (![10, 11, 12].includes(grade)) throw badRequest("UserProfile.grade must be 10/11/12");
  if (!Array.isArray(interests) || interests.length === 0) throw badRequest("UserProfile.interests required");
  if (!Goals.includes(goal)) throw badRequest("UserProfile.goal invalid");
  if (typeof availableTimePerDay !== "number" || availableTimePerDay < 15) throw badRequest("availableTimePerDay invalid");
  if (typeof preferredDays !== "number" || preferredDays < 1 || preferredDays > 7) throw badRequest("preferredDays invalid");
  if (!behaviorMetrics) throw badRequest("behaviorMetrics required");
  return true;
}

export function assertProgressUpdate(input) {
  if (!input) throw badRequest("payload required");
  if (typeof input.userId !== "string") throw badRequest("userId required");
  if (typeof input.planId !== "string") throw badRequest("planId required");
  if (typeof input.taskId !== "string") throw badRequest("taskId required");
  if (typeof input.completed !== "boolean") throw badRequest("completed must be boolean");
  return true;
}
