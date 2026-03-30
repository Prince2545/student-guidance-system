import { apiFetch } from "./http.js";

export const Api = {
  signup: ({ name, email, password, phone, birthdate, securityQuestion, securityAnswer }) =>
    apiFetch("/auth/signup", { method: "POST", body: { name, email, password, phone, birthdate, securityQuestion, securityAnswer } }),
  login: ({ email, password }) => apiFetch("/auth/login", { method: "POST", body: { email, password } }),
  me: () => apiFetch("/auth/me"),
  updateProfile: ({ name, email, phone, birthdate }) => apiFetch("/auth/profile", { method: "PATCH", body: { name, email, phone, birthdate } }),
  changePassword: ({ oldPassword, newPassword }) => apiFetch("/auth/password/change", { method: "POST", body: { oldPassword, newPassword } }),
  changeSecurityQuestion: ({ oldPassword, securityQuestion, securityAnswer }) =>
    apiFetch("/auth/security/change", { method: "POST", body: { oldPassword, securityQuestion, securityAnswer } }),
  requestPasswordResetQuestion: ({ email }) => apiFetch("/auth/reset/question", { method: "POST", body: { email } }),
  confirmPasswordReset: ({ email, answer, newPassword }) =>
    apiFetch("/auth/reset/confirm", { method: "POST", body: { email, answer, newPassword } }),
  listProjects: () => apiFetch("/projects"),
  createProject: ({ title, description }) => apiFetch("/projects", { method: "POST", body: { title, description } }),
  listTasks: () => apiFetch("/tasks"),
  createTask: ({ projectId, ...task }) => apiFetch(`/projects/${encodeURIComponent(projectId)}/tasks`, { method: "POST", body: task }),
  updateTask: ({ taskId, ...patch }) => apiFetch(`/tasks/${encodeURIComponent(taskId)}`, { method: "PATCH", body: patch }),
  deleteTask: (taskId) => apiFetch(`/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" }),
  addAttachment: ({ taskId, ...attachment }) => apiFetch(`/tasks/${encodeURIComponent(taskId)}/attachments`, { method: "POST", body: attachment }),
  aiFromIdea: ({ idea }) => apiFetch("/ai/tasks/from-idea", { method: "POST", body: { idea } }),
  generatePlan: (user) => apiFetch("/generate-plan", { method: "POST", body: { user } }),
  getRoadmap: (userId, { careerId, subjectStream } = {}) => {
    const qs = new URLSearchParams({ userId: String(userId) });
    if (careerId) qs.set("careerId", String(careerId));
    if (subjectStream) qs.set("subjectStream", String(subjectStream));
    return apiFetch(`/roadmap?${qs.toString()}`);
  },
  getProgress: (userId) => apiFetch(`/progress?userId=${encodeURIComponent(userId)}`),
  updateProgress: ({ userId, planId, taskId, completed }) =>
    apiFetch("/progress/update", { method: "POST", body: { userId, planId, taskId, completed } }),
  careerAnalyze: ({ phase1ImageSelections, phase2Responses, phase3Responses, skipped }) =>
    apiFetch("/career/test/analyze", {
      method: "POST",
      body: { phase1ImageSelections, phase2Responses, phase3Responses, skipped },
    }),
  careerLatest: () => apiFetch("/career/test/latest"),
  careerLibraryCatalog: () => apiFetch("/career/library"),
  generateCareerTasks: ({ careerId, grade, availableTimePerDay, subjectStream, testRunId }) =>
    apiFetch("/career/tasks/generate", {
      method: "POST",
      body: { careerId, grade, availableTimePerDay, subjectStream, testRunId },
    }),
  advanceCareerTasks: ({ planId, completedTaskId }) =>
    apiFetch("/career/tasks/advance", {
      method: "POST",
      body: { planId, completedTaskId },
    }),
  aiGenerateQuestions: ({ career, user_data, progress_data }) =>
    apiFetch("/api/ai/generate-questions", { method: "POST", body: { career, user_data, progress_data } }),
  aiGenerateScenarios: ({ career, user_data, progress_data }) =>
    apiFetch("/api/ai/generate-scenarios", { method: "POST", body: { career, user_data, progress_data } }),
  aiAnalyzeTest: ({ career, user_data, task_data, progress_data }) =>
    apiFetch("/api/ai/analyze-test", { method: "POST", body: { career, user_data, task_data, progress_data } }),
  aiGenerateTasks: ({ career, user_data, task_data, progress_data }) =>
    apiFetch("/api/ai/generate-tasks", { method: "POST", body: { career, user_data, task_data, progress_data } }),
  aiEvaluateTask: ({ career, user_data, task_data, progress_data }) =>
    apiFetch("/api/ai/evaluate-task", { method: "POST", body: { career, user_data, task_data, progress_data } }),
  aiDashboardAnalysis: ({ career, user_data, progress_data }) =>
    apiFetch("/api/ai/dashboard-analysis", { method: "POST", body: { career, user_data, progress_data } }),
  aiGeneratePortfolio: ({ career, user_data, task_data, progress_data }) =>
    apiFetch("/api/ai/generate-portfolio", { method: "POST", body: { career, user_data, task_data, progress_data } }),
};
