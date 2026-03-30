import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { analyzeCareerTest, getLatestCareerResult, getCareerLibraryCatalog } from "../controllers/career-test.controller.js";
import { advanceCareerTasks, generateCareerTasks } from "../controllers/career-tasks.controller.js";

const router = Router();
router.use(requireAuth);

router.post("/career/test/analyze", analyzeCareerTest);
router.get("/career/test/latest", getLatestCareerResult);
router.get("/career/library", getCareerLibraryCatalog);
router.post("/career/tasks/generate", generateCareerTasks);
router.post("/career/tasks/advance", advanceCareerTasks);

export default router;

