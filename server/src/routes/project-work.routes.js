import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { createProject, listProjects, removeProject, updateProject } from "../controllers/project-work.controller.js";

const router = Router();
router.use(requireAuth);
router.get("/projects", listProjects);
router.post("/projects", createProject);
router.patch("/projects/:projectId", updateProject);
router.delete("/projects/:projectId", removeProject);

export default router;
