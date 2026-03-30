import { create } from "zustand";
import { Api } from "../api/endpoints.js";
import { getAuthToken, setAuthToken } from "../api/http.js";
import { deleteAttachmentBlob, putAttachmentBlob } from "../utils/localFilesDb.js";

const LS_KEY = "sgs_profile_v1";
const LS_ONBOARDING = "sgs_onboarding_v1";
const LS_TASKS = "sgs_tasks_v1";
const LS_USER = "sgs_auth_user_v1";
const LS_PROJECT = "sgs_project_v1";
const LS_CAREER_TEST = "sgs_career_test_v1";
const LS_CAREER_TASKS_ACTIVE = "sgs_career_tasks_active_v1";
const LS_SELECTED_CAREER = "sgs_selected_career_v1";

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY));
  } catch {
    return null;
  }
}

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(LS_TASKS)) || [];
  } catch {
    return [];
  }
}

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(LS_USER));
  } catch {
    return null;
  }
}

function loadCareerTest() {
  try {
    return JSON.parse(localStorage.getItem(LS_CAREER_TEST));
  } catch {
    return null;
  }
}

function makeId(prefix = "task") {
  return `${prefix}_${Date.now().toString(16)}_${Math.random().toString(16).slice(2, 8)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function persistTasks(tasks) {
  localStorage.setItem(LS_TASKS, JSON.stringify(tasks));
}

function getLocalDayKey(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getLastCompletedLocalDayKey(tasks) {
  let last = null;
  for (const t of tasks || []) {
    if (!t) continue;
    const iso = t.completedAt || (t.status === "completed" ? t.updatedAt : null) || null;
    if (!iso) continue;
    const ts = new Date(iso).getTime();
    if (!Number.isFinite(ts)) continue;
    if (!last || ts > last.ts) last = { ts, key: getLocalDayKey(iso), id: t.id };
  }
  return last?.key || null;
}

function normalizeTask(input) {
  const now = nowIso();
  return {
    id: input.id || makeId(),
    title: input.title || "Untitled task",
    description: input.description || "",
    category: input.category || "general",
    status: input.status || "pending",
    priority: input.priority || "medium",
    estimatedTime: Number(input.estimatedTime || 30),
    notes: input.notes || "",
    attachments: Array.isArray(input.attachments) ? input.attachments : [],
    steps: Array.isArray(input.steps) ? input.steps : [],
    materialsRequired: Array.isArray(input.materialsRequired) ? input.materialsRequired : [],
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
    completedAt: input.completedAt || null,
    completedDate: input.completedDate || null,

    // Career discovery/task queue fields (sequential missions).
    scope: input.scope || "daily",
    source: input.source || "manual",
    careerId: input.careerId ?? null,
    portfolioArtifact: Boolean(input.portfolioArtifact),
    subjectStream: input.subjectStream || null,
    grade: input.grade !== undefined && input.grade !== null ? Number(input.grade) : null,
    difficulty: input.difficulty !== undefined && input.difficulty !== null ? Number(input.difficulty) : null,
    testRunId: input.testRunId || null,

    sequenceIndex: input.sequenceIndex !== undefined && input.sequenceIndex !== null ? Number(input.sequenceIndex) : null,
    isUnlocked: Boolean(input.isUnlocked),
    scheduledDate: input.scheduledDate || null,

    why: input.why || "",
    expectedOutcome: input.expectedOutcome || "",
    difficultyTier: input.difficultyTier || null,
  };
}

function mergeServerWithLocalTasks(serverTasks, localTasks) {
  const localById = new Map((localTasks || []).map((t) => [t.id, t]));
  return (serverTasks || []).map((serverTask) => {
    const local = localById.get(serverTask.id);
    if (!local) return serverTask;
    const localAttachments = Array.isArray(local.attachments) ? local.attachments : [];
    const serverAttachments = Array.isArray(serverTask.attachments) ? serverTask.attachments : [];
    const mergedCompleted =
      local.status === "completed" ||
      serverTask.status === "completed" ||
      Boolean(local.completedAt) ||
      Boolean(serverTask.completedAt) ||
      Boolean(local.completedDate);
    return {
      ...serverTask,
      notes: local.notes || serverTask.notes,
      attachments: localAttachments.length ? localAttachments : serverAttachments,
      status: mergedCompleted ? "completed" : serverTask.status || "pending",
      completedAt: mergedCompleted ? local.completedAt || serverTask.completedAt || null : null,
      completedDate: mergedCompleted
        ? local.completedDate ||
          (local.completedAt ? new Date(local.completedAt).toDateString() : null) ||
          (serverTask.completedAt ? new Date(serverTask.completedAt).toDateString() : null) ||
          serverTask.completedDate ||
          null
        : null
    };
  });
}

function deriveInterestsFromSubjectStream(subjectStream) {
  const s = String(subjectStream || "").toLowerCase();
  if (s.includes("computerscience")) return ["coding", "data"];
  if (s.includes("science")) return ["science", "data"];
  if (s.includes("commerce")) return ["business", "finance"];
  if (s.includes("arts")) return ["writing", "content", "design"];
  if (s.includes("design")) return ["design", "writing"];
  if (s.includes("vocational")) return ["business", "science"];
  return ["coding"];
}

export const useGuidanceStore = create((set, get) => ({
  appReady: false,
  loading: false,
  error: null,
  authToken: getAuthToken(),
  authUser: loadUser(),
  currentProjectId: localStorage.getItem(LS_PROJECT),
  onboardingComplete: localStorage.getItem(LS_ONBOARDING) === "1",
  careerTestRun: loadCareerTest()?.testRun || null,
  careerAnalysis: loadCareerTest()?.analysis || null,
  careerTasksActivated: localStorage.getItem(LS_CAREER_TASKS_ACTIVE) === "1",
  profile: loadProfile(),
  tasks: loadTasks(),
  selectedCareerId: localStorage.getItem(LS_SELECTED_CAREER) || null,
  selectedTaskId: null,
  daily: null,
  weekly: null,
  projects: [],
  plan: null,
  roadmap: null,
  progress: null,
  adaptive: null,
  setError: (error) => set({ error }),
  setAppReady: (ready) => set({ appReady: ready }),
  setSelectedCareerId: (careerId) => {
    const next = careerId ? String(careerId) : null;
    if (next) localStorage.setItem(LS_SELECTED_CAREER, next);
    else localStorage.removeItem(LS_SELECTED_CAREER);
    set({ selectedCareerId: next });
  },
  retakeCareerTestAndClearLocal: () => {
    localStorage.removeItem(LS_ONBOARDING);
    localStorage.removeItem(LS_TASKS);
    localStorage.removeItem(LS_CAREER_TEST);
    localStorage.removeItem(LS_CAREER_TASKS_ACTIVE);
    localStorage.removeItem(LS_SELECTED_CAREER);
    set({
      onboardingComplete: false,
      careerTestRun: null,
      careerAnalysis: null,
      careerTasksActivated: false,
      tasks: [],
      plan: null,
      roadmap: null,
      progress: null,
      selectedCareerId: null
    });
  },
  signup: async ({ name, email, password, phone, birthdate, securityQuestion, securityAnswer }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.signup({
        name,
        email: String(email || "").trim(),
        password,
        phone,
        birthdate,
        securityQuestion,
        securityAnswer
      });
      setAuthToken(resp.data.token);
      localStorage.setItem(LS_USER, JSON.stringify(resp.data.user));
      localStorage.setItem("isLoggedIn", "true");
      set({ authToken: resp.data.token, authUser: resp.data.user, loading: false });
      await get().ensureProject();
      await get().fetchTasks();
      await get().refreshProgress();
      await get().loadRoadmap();
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  login: async ({ email, password }) => {
    set({ loading: true, error: null });
    const emailTrim = String(email || "").trim();
    try {
      const resp = await Api.login({ email: emailTrim, password });
      setAuthToken(resp.data.token);
      localStorage.setItem(LS_USER, JSON.stringify(resp.data.user));
      localStorage.setItem("isLoggedIn", "true");
      set({ authToken: resp.data.token, authUser: resp.data.user, loading: false });
      await get().ensureProject();
      await get().fetchTasks();
      await get().refreshProgress();
      await get().loadRoadmap();
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  logout: () => {
    setAuthToken("");
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("tasks");
    localStorage.removeItem("progress");
    localStorage.removeItem("selectedCareer");
    localStorage.removeItem("onboardingComplete");
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LS_ONBOARDING);
    localStorage.removeItem(LS_TASKS);
    localStorage.removeItem(LS_USER);
    localStorage.removeItem(LS_PROJECT);
    localStorage.removeItem(LS_CAREER_TEST);
    localStorage.removeItem(LS_CAREER_TASKS_ACTIVE);
    localStorage.removeItem(LS_SELECTED_CAREER);
    set({
      authToken: null,
      authUser: null,
      currentProjectId: null,
      onboardingComplete: false,
      tasks: [],
      selectedTaskId: null,
      careerTestRun: null,
      careerAnalysis: null,
      careerTasksActivated: false,
      profile: null,
      plan: null,
      roadmap: null,
      progress: null,
      daily: null,
      weekly: null,
      adaptive: null,
      selectedCareerId: null,
      error: null
    });
  },
  requestPasswordResetQuestion: async ({ email }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.requestPasswordResetQuestion({ email });
      set({ loading: false, error: null });
      return resp?.data?.securityQuestion || "";
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  confirmPasswordReset: async ({ email, answer, newPassword }) => {
    set({ loading: true, error: null });
    try {
      await Api.confirmPasswordReset({ email, answer, newPassword });
      set({ loading: false, error: null });
      return true;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  updateProfile: async ({ name, email, phone, birthdate }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.updateProfile({ name, email, phone, birthdate });
      localStorage.setItem(LS_USER, JSON.stringify(resp.data));
      set({ authUser: resp.data, loading: false, error: null });
      return resp.data;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  changePassword: async ({ oldPassword, newPassword }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.changePassword({ oldPassword, newPassword });
      localStorage.setItem(LS_USER, JSON.stringify(resp.data));
      set({ authUser: resp.data, loading: false, error: null });
      return resp.data;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  changeSecurityQuestion: async ({ oldPassword, securityQuestion, securityAnswer }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.changeSecurityQuestion({ oldPassword, securityQuestion, securityAnswer });
      localStorage.setItem(LS_USER, JSON.stringify(resp.data));
      set({ authUser: resp.data, loading: false, error: null });
      return resp.data;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  ensureProject: async () => {
    try {
      const projects = await Api.listProjects();
      if (projects.data.length > 0) {
        localStorage.setItem(LS_PROJECT, projects.data[0].id);
        set({ currentProjectId: projects.data[0].id });
        return projects.data[0].id;
      }
      const created = await Api.createProject({ title: "My Workspace", description: "Default project" });
      localStorage.setItem(LS_PROJECT, created.data.id);
      set({ currentProjectId: created.data.id });
      return created.data.id;
    } catch {
      return null;
    }
  },
  fetchTasks: async () => {
    try {
      const resp = await Api.listTasks();
      const serverTasks = resp.data.map(normalizeTask);
      const merged = mergeServerWithLocalTasks(serverTasks, get().tasks);
      const tasks = merged;
      persistTasks(tasks);
      set({ tasks });
    } catch (e) {
      set({ error: e.message || String(e) });
    }
  },
  setProfile: (patch) => {
    const base = get().profile || {
      id: `user_${Date.now().toString(16)}`,
      grade: 11,
      interests: [],
      goal: "explore",
      availableTimePerDay: 60,
      preferredDays: 5,
      behaviorMetrics: { completionRate: 0.5, streak: 0, consistencyScore: 50 }
    };
    const next = { ...base, ...patch };
    localStorage.setItem(LS_KEY, JSON.stringify(next));
    set({ profile: next });
  },
  analyzeCareerTest: async ({ phase1ImageSelections, phase2Responses, phase3Responses, skipped }) => {
    set({ loading: true, error: null });
    try {
      const resp = await Api.careerAnalyze({ phase1ImageSelections, phase2Responses, phase3Responses, skipped });
      const testRun = resp?.data?.testRun || null;
      let latestAnalysis = resp?.data?.latestAnalysis || null;
      try {
        const aiResp = await Api.aiAnalyzeTest({
          career: latestAnalysis?.ranked?.[0]?.careerName || "",
          user_data: { phase1ImageSelections, phase2Responses, phase3Responses, skipped },
          task_data: {},
          progress_data: {}
        });
        const aiData = aiResp?.data || null;
        if (aiData && latestAnalysis) {
          latestAnalysis = { ...latestAnalysis, aiInsights: aiData };
        }
      } catch {
        // Non-critical: keep primary server analysis response.
      }

      const persisted = { testRun, analysis: latestAnalysis };
      localStorage.setItem(LS_CAREER_TEST, JSON.stringify(persisted));

      set({
        loading: false,
        error: null,
        careerTestRun: testRun,
        careerAnalysis: latestAnalysis,
        careerTasksActivated: false,
      });
      return latestAnalysis;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  setCareerAnalysisFromDirectChoice: (analysis) => {
    const persisted = { testRun: null, analysis };
    localStorage.setItem(LS_CAREER_TEST, JSON.stringify(persisted));
    set({
      careerTestRun: null,
      careerAnalysis: analysis,
      careerTasksActivated: false,
    });
  },
  generateCareerTasks: async ({ careerId, grade, availableTimePerDay, subjectStream }) => {
    set({ loading: true, error: null });
    try {
      const profileId = get().authUser?.id || `user_${Date.now().toString(16)}`;
      const inferredInterests = deriveInterestsFromSubjectStream(subjectStream);

      // Create/update profile so roadmap/progress endpoints have a user profile.
      get().setProfile({
        id: profileId,
        grade: Number(grade),
        interests: inferredInterests,
        goal: "explore",
        availableTimePerDay: Number(availableTimePerDay),
        preferredDays: 5,
        behaviorMetrics: get().profile?.behaviorMetrics || { completionRate: 0.5, streak: 0, consistencyScore: 50 },
      });

      await get().ensureProject();
      let aiRoadmap = null;
      try {
        const aiResp = await Api.aiGenerateTasks({
          career: String(careerId),
          user_data: { grade: Number(grade), availableTimePerDay: Number(availableTimePerDay), subjectStream },
          task_data: {},
          progress_data: {}
        });
        aiRoadmap = aiResp?.data?.tasks || null;
      } catch {
        aiRoadmap = null;
      }

      const careerIdNormalized = String(careerId || "").trim();
      if (!careerIdNormalized) throw new Error("careerId required for task generation");

      const resp = await Api.generateCareerTasks({
        careerId: careerIdNormalized,
        grade: Number(grade),
        availableTimePerDay: Number(availableTimePerDay),
        subjectStream,
        aiRoadmap
      });

      const tasks = resp?.data?.tasks || [];
      const plan = resp?.data?.plan || null;

      persistTasks(tasks);
      set({
        loading: false,
        error: null,
        tasks,
        plan,
        careerTasksActivated: true,
      });

      // Best-effort refresh of analytics + roadmap for the new profile.
      try {
        const [progressResp, roadmapResp] = await Promise.all([
          Api.getProgress(profileId),
          Api.getRoadmap(profileId, { careerId, subjectStream })
        ]);
        set({
          progress: progressResp?.data || progressResp,
          roadmap: roadmapResp?.data || roadmapResp,
        });
      } catch {
        // Non-critical for core tasks generation.
      }

      localStorage.setItem(LS_CAREER_TASKS_ACTIVE, "1");
      return resp?.data || null;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  activateCareerOwnTasks: async ({ subjectStream }) => {
    set({ loading: true, error: null });
    try {
      const profileId = get().authUser?.id || `user_${Date.now().toString(16)}`;
      const inferredInterests = deriveInterestsFromSubjectStream(subjectStream);

      get().setProfile({
        id: profileId,
        grade: get().profile?.grade ?? 11,
        interests: inferredInterests,
        goal: "explore",
        availableTimePerDay: get().profile?.availableTimePerDay ?? 60,
        preferredDays: 5,
        behaviorMetrics: get().profile?.behaviorMetrics || { completionRate: 0.5, streak: 0, consistencyScore: 50 },
      });

      await get().ensureProject();
      set({ loading: false, error: null, careerTasksActivated: true });
      localStorage.setItem(LS_CAREER_TASKS_ACTIVE, "1");
      return true;
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
      throw e;
    }
  },
  retakeCareerTest: () => {
    localStorage.removeItem(LS_CAREER_TEST);
    localStorage.removeItem(LS_CAREER_TASKS_ACTIVE);
    localStorage.removeItem(LS_SELECTED_CAREER);
    set({
      careerTestRun: null,
      careerAnalysis: null,
      careerTasksActivated: false,
      plan: null,
      progress: null,
      roadmap: null,
      selectedCareerId: null
    });
  },
  selectTask: (taskId) => set({ selectedTaskId: taskId }),
  closeTask: () => set({ selectedTaskId: null }),
  createTask: (taskInput) => {
    const task = normalizeTask(taskInput);
    set((state) => ({ tasks: [task, ...state.tasks], selectedTaskId: task.id }));
    persistTasks([task, ...get().tasks.filter((t) => t.id !== task.id)]);
    (async () => {
      try {
        const projectId = get().currentProjectId || (await get().ensureProject());
        if (!projectId) return;
        const resp = await Api.createTask({ projectId, ...task });
        const serverTask = normalizeTask(resp.data);
        set((state) => ({
          tasks: [serverTask, ...state.tasks.filter((t) => t.id !== task.id)],
          selectedTaskId: serverTask.id
        }));
        persistTasks(get().tasks);
      } catch (e) {
        set({ error: e.message || String(e) });
      }
    })();
  },
  updateTask: (taskId, patch) => {
    set((state) => {
      const tasks = state.tasks.map((t) =>
        t.id === taskId ? { ...t, ...patch, updatedAt: nowIso() } : t
      );
      persistTasks(tasks);
      return { tasks };
    });
    (async () => {
      try {
        await Api.updateTask({ taskId, ...patch });
      } catch (e) {
        set({ error: e.message || String(e) });
      }
    })();
  },
  deleteTask: (taskId) => {
    set((state) => {
      const tasks = state.tasks.filter((t) => t.id !== taskId);
      persistTasks(tasks);
      return { tasks, selectedTaskId: state.selectedTaskId === taskId ? null : state.selectedTaskId };
    });
    (async () => {
      try {
        await Api.deleteTask(taskId);
      } catch (e) {
        set({ error: e.message || String(e) });
      }
    })();
  },
  toggleTaskDoneLocal: (taskId) => {
    set((state) => {
      const tasks = state.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status: t.status === "completed" ? "pending" : "completed", updatedAt: nowIso() }
          : t
      );
      persistTasks(tasks);
      return { tasks };
    });
    (async () => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task) return;
      try {
        await Api.updateTask({ taskId, status: task.status });
      } catch (e) {
        set({ error: e.message || String(e) });
      }
    })();
  },
  addTaskAttachment: (taskId, attachment) => {
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const prev = Array.isArray(t.attachments) ? t.attachments : [];
        const attachments = [...prev, { id: makeId("att"), ...attachment }];
        return { ...t, attachments, updatedAt: nowIso() };
      });
      persistTasks(tasks);
      return { tasks };
    });
    (async () => {
      try {
        await Api.addAttachment({ taskId, ...attachment });
      } catch (e) {
        set({ error: e.message || String(e) });
      }
    })();
  },
  uploadTaskAttachment: async (taskId, file) => {
    set({ error: null });
    try {
      if (!file) throw new Error("file is required");
      const localKey = makeId("blob");
      await putAttachmentBlob({
        id: localKey,
        blob: file,
        name: file.name || "upload",
        type: file.type || "application/octet-stream"
      });
      const attachment = {
        id: makeId("att"),
        name: file.name || "upload",
        url: `local-file:${localKey}`,
        type: "local-file",
        localBlobKey: localKey,
        createdAt: nowIso()
      };
      set((state) => {
        const tasks = state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            attachments: [...(t.attachments || []), attachment],
            updatedAt: nowIso()
          };
        });
        persistTasks(tasks);
        return { tasks };
      });
      return attachment;
    } catch (e) {
      set({ error: e.message || String(e) });
      throw e;
    }
  },
  removeTaskAttachment: (taskId, attachmentId) => {
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const prevAtt = Array.isArray(t.attachments) ? t.attachments : [];
        const target = prevAtt.find((a) => a.id === attachmentId);
        if (target?.localBlobKey) {
          deleteAttachmentBlob(target.localBlobKey).catch(() => {});
        }
        const attachments = prevAtt.filter((a) => a.id !== attachmentId);
        return { ...t, attachments, updatedAt: nowIso() };
      });
      persistTasks(tasks);
      return { tasks };
    });
  },
  completeOnboarding: async () => {
    // Career discovery onboarding gate is controlled by `setOnboardingComplete()`
    // (triggered when the test reaches the `results` stage).
    await get().generatePlan();
  },
  setOnboardingComplete: (val) => {
    const next = Boolean(val);
    if (next) localStorage.setItem(LS_ONBOARDING, "1");
    else localStorage.removeItem(LS_ONBOARDING);
    if (next) localStorage.setItem("onboardingComplete", "true");
    else localStorage.removeItem("onboardingComplete");
    set({ onboardingComplete: next });
  },
  resetExperience: () => {
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LS_ONBOARDING);
    localStorage.removeItem(LS_TASKS);
    localStorage.removeItem(LS_USER);
    localStorage.removeItem(LS_PROJECT);
    localStorage.removeItem(LS_CAREER_TEST);
    localStorage.removeItem(LS_CAREER_TASKS_ACTIVE);
    localStorage.removeItem(LS_SELECTED_CAREER);
    setAuthToken("");
    set({
      authToken: null,
      authUser: null,
      currentProjectId: null,
      onboardingComplete: false,
      careerTestRun: null,
      careerAnalysis: null,
      careerTasksActivated: false,
      profile: null,
      tasks: [],
      selectedTaskId: null,
      daily: null,
      weekly: null,
      projects: [],
      plan: null,
      roadmap: null,
      progress: null,
      adaptive: null,
      error: null
    });
  },
  generatePlan: async () => {
    if (!get().profile) return;
    set({ loading: true, error: null });
    try {
      const resp = await Api.generatePlan(get().profile);
      const plannedTasks = (resp.data.daily?.tasks || []).map((t) =>
        normalizeTask({
          id: t.id,
          title: t.title,
          description: "",
          category: t.category,
          status: "pending",
          priority: t.difficulty >= 4 ? "high" : t.difficulty >= 3 ? "medium" : "low",
          estimatedTime: t.estimatedTime,
          notes: "",
          attachments: [],
          createdAt: nowIso(),
          updatedAt: nowIso()
        })
      );
      const existing = get().tasks;
      const mergedMap = new Map(existing.map((t) => [t.id, t]));
      for (const task of plannedTasks) {
        if (!mergedMap.has(task.id)) mergedMap.set(task.id, task);
      }
      const mergedTasks = Array.from(mergedMap.values());
      persistTasks(mergedTasks);
      set({
        daily: resp.data.daily,
        weekly: resp.data.weekly,
        projects: resp.data.projects,
        plan: resp.data.plan,
        tasks: mergedTasks,
        loading: false
      });
      const projectId = get().currentProjectId || (await get().ensureProject());
      if (projectId) {
        for (const task of plannedTasks) {
          // eslint-disable-next-line no-await-in-loop
          await Api.createTask({ projectId, ...task });
        }
        await get().fetchTasks();
      }
      await get().refreshProgress();
      await get().loadRoadmap();
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
    }
  },
  loadRoadmap: async () => {
    if (!get().profile) return;
    try {
      const profileId = get().profile.id;
      const selectedCareerId = get().selectedCareerId || null;
      const careerTask = selectedCareerId
        ? (get().tasks || []).find((t) => t.careerId === selectedCareerId) || null
        : (get().tasks || []).find((t) => t.careerId) || null;
      const resp = await Api.getRoadmap(profileId, {
        careerId: selectedCareerId || careerTask?.careerId || null,
        subjectStream: careerTask?.subjectStream || null
      });
      set({ roadmap: resp.data });
    } catch (e) {
      set({ error: e.message || String(e) });
    }
  },
  refreshProgress: async () => {
    if (!get().profile) return;
    try {
      const resp = await Api.getProgress(get().profile.id);
      set({ progress: resp.data });
    } catch (e) {
      set({ error: e.message || String(e) });
    }
  },
  toggleTask: async (taskId, completed) => {
    const { profile, plan } = get();
    const existing = get().tasks.find((t) => t.id === taskId) || null;

    const todayKey = getLocalDayKey(new Date());
    const lastCompletedKey = getLastCompletedLocalDayKey(get().tasks);

    // Enforce: only one task completion per local day.
    if (completed && existing?.status !== "completed" && lastCompletedKey && lastCompletedKey === todayKey) {
      set({ error: "Next task will unlock tomorrow" });
      return;
    }

    // Idempotency: completing an already completed task should be a no-op.
    if (completed && existing?.status === "completed") return;

    // Hardening: never advance from a locked task (backend also enforces).
    if (completed && existing && existing.isUnlocked === false) return;

    const nextStatus = completed ? "completed" : "pending";

    // 1) Update task state immediately for responsive UI.
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          status: nextStatus,
          completedAt: completed ? nowIso() : null,
          completedDate: completed ? new Date().toDateString() : null,
          updatedAt: nowIso()
        };
      });
      persistTasks(tasks);
      return { tasks };
    });

    // 2) Persist task completion status.
    try {
      await Api.updateTask({ taskId, status: nextStatus, completedAt: completed ? nowIso() : null });
    } catch (e) {
      set({ error: e.message || String(e) });
    }

    // 3) If we have an active plan + profile, update progress analytics too.
    if (!plan || !profile) return;

    set({ loading: true, error: null });
    try {
      const resp = await Api.updateProgress({ userId: profile.id, planId: plan.id, taskId, completed });

      const shouldAdvance = completed && plan?.meta?.generatedFrom === "career" && Boolean(plan?.id);

      // Unlock sequential next task for career-guided task queues.
      // (We refresh tasks after unlock to pull updated `isUnlocked` state.)
      if (shouldAdvance) {
        await Api.advanceCareerTasks({ planId: plan.id, completedTaskId: taskId });
        await get().fetchTasks();
      }

      set((state) => ({
        plan: {
          ...state.plan,
          completionStatus: {
            ...(state.plan?.completionStatus || {}),
            [taskId]: completed
          }
        },
        progress: resp.data.progress,
        adaptive: resp.data.adaptive,
        loading: false
      }));
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
    }
  }
}));
