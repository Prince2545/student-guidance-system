import { create } from "zustand";
import { Api } from "../api/endpoints.js";

const LS_KEY = "sgs_profile_v1";
const LS_ONBOARDING = "sgs_onboarding_v1";

function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY));
  } catch {
    return null;
  }
}

export const useGuidanceStore = create((set, get) => ({
  appReady: false,
  loading: false,
  error: null,
  onboardingComplete: localStorage.getItem(LS_ONBOARDING) === "1",
  profile: loadProfile(),
  daily: null,
  weekly: null,
  projects: [],
  plan: null,
  roadmap: null,
  progress: null,
  adaptive: null,
  setAppReady: (ready) => set({ appReady: ready }),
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
  completeOnboarding: async () => {
    localStorage.setItem(LS_ONBOARDING, "1");
    set({ onboardingComplete: true });
    await get().generatePlan();
  },
  resetExperience: () => {
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LS_ONBOARDING);
    set({
      onboardingComplete: false,
      profile: null,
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
      set({
        daily: resp.data.daily,
        weekly: resp.data.weekly,
        projects: resp.data.projects,
        plan: resp.data.plan,
        loading: false
      });
      await get().refreshProgress();
      await get().loadRoadmap();
    } catch (e) {
      set({ loading: false, error: e.message || String(e) });
    }
  },
  loadRoadmap: async () => {
    if (!get().profile) return;
    try {
      const resp = await Api.getRoadmap(get().profile.id);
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
    if (!plan) return;
    set({ loading: true, error: null });
    try {
      const resp = await Api.updateProgress({ userId: profile.id, planId: plan.id, taskId, completed });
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
