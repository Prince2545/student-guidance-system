import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  analyzeTest,
  dashboardAnalysis,
  evaluateTask,
  generateFromIdea,
  generatePortfolio,
  generateQuestions,
  generateScenarios,
  generateTasks
} from "../controllers/ai.controller.js";

const router = Router();
router.use(requireAuth);
router.post("/ai/tasks/from-idea", generateFromIdea);
router.post("/api/ai/generate-questions", generateQuestions);
router.post("/api/ai/generate-scenarios", generateScenarios);
router.post("/api/ai/analyze-test", analyzeTest);
router.post("/api/ai/generate-tasks", generateTasks);
router.post("/api/ai/evaluate-task", evaluateTask);
router.post("/api/ai/dashboard-analysis", dashboardAnalysis);
router.post("/api/ai/generate-portfolio", generatePortfolio);

export default router;
