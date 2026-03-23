import { apiFetch } from "./http.js";

export const Api = {
  generatePlan: (user) => apiFetch("/generate-plan", { method: "POST", body: { user } }),
  getRoadmap: (userId) => apiFetch(`/roadmap?userId=${encodeURIComponent(userId)}`),
  getProgress: (userId) => apiFetch(`/progress?userId=${encodeURIComponent(userId)}`),
  updateProgress: ({ userId, planId, taskId, completed }) =>
    apiFetch("/progress/update", { method: "POST", body: { userId, planId, taskId, completed } })
};
